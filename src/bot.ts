import {
  ChannelType, Client, Events, GatewayIntentBits, InteractionContextType, MessageFlags, PermissionFlagsBits,
  SlashCommandBuilder, type ButtonInteraction, type ChatInputCommandInteraction, type Guild, type Interaction,
  type Message,
} from 'discord.js';
import { ACTIONS, parseName, type Stage } from './game.ts';
import type { PetService } from './service.ts';
import type { Pet } from './store.ts';
import { BUTTONS, cooldownText, evolutionText, NO_PET, petName, petView, REFUSAL_TEXT, topView } from './views.ts';

const TICK = 60_000;
const DEFAULT_COAXERS = 3;
const NAME_RULE = 'Tên pet phải dài từ 1 đến 20 ký tự.';

const REQUIRED_PERMISSIONS = {
  ViewChannel: 'View Channel',
  SendMessages: 'Send Messages',
  EmbedLinks: 'Embed Links',
  ManageChannels: 'Manage Channels',
} as const;

const command = (name: string, description: string) =>
  new SlashCommandBuilder().setName(name).setDescription(description).setContexts(InteractionContextType.Guild);

export const commands = [
  command('nhanpet', 'Nhận một bé pet cho cả server nuôi chung')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) => o.setName('ten').setDescription('Tên pet, 1-20 ký tự').setMaxLength(20).setRequired(true))
    .addChannelOption((o) =>
      o.setName('kenh').setDescription('Kênh riêng của pet, bot SẼ ĐỔI TÊN kênh này')
        .addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addIntegerOption((o) =>
      o.setName('songuoidove').setDescription('Số người cần để dỗ pet về, mặc định 3').setMinValue(1).setMaxValue(5)),
  command('pet', 'Xem pet của server và chăm nó'),
  command('toppet', 'Top 10 người chăm pet nhiều nhất'),
  command('doiten', 'Đổi tên pet')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) => o.setName('ten').setDescription('Tên mới, 1-20 ký tự').setMaxLength(20).setRequired(true)),
].map((c) => c.toJSON());

export function createBot(service: PetService) {
  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
    allowedMentions: { parse: [] },
  });
  /** Skips database work for members who chatted within the cooldown. */
  const recentChats = new Map<string, number>();
  let timer: NodeJS.Timeout | undefined;
  let ticking = false;

  client.once(Events.ClientReady, async (ready) => {
    console.log(`Logged in as ${ready.user.tag}`);
    try {
      await ready.application.commands.set(commands);
    } catch (error) {
      console.error('Could not register slash commands', error);
    }
    timer = setInterval(() => void tick(), TICK);
    void tick();
  });
  client.on(Events.Error, (error) => console.error('Discord client error', error));
  client.on(Events.MessageCreate, (message) => void onMessage(message));
  client.on(Events.InteractionCreate, (interaction) => void onInteraction(interaction));

  async function tick() {
    if (ticking) return;
    ticking = true;
    try {
      const now = Date.now();
      for (const [key, at] of recentChats) if (now - at >= ACTIONS.chat.cooldown) recentChats.delete(key);
      for (const { pet, channelName } of await service.dueRenames(now)) {
        const channel = client.guilds.cache.get(pet._id)?.channels.cache.get(pet.channelId);
        if (!channel) continue; // the bot was removed or the channel was deleted
        await service.renameStarted(pet._id, now);
        // Not awaited: Discord may hold a rate limited rename for minutes.
        channel.setName(channelName, 'Pet state changed')
          .then(() => service.renameDone(pet._id, channelName))
          .catch((error) => console.error(`Could not rename the channel in guild ${pet._id}`, error));
      }
    } catch (error) {
      console.error('Tick failed', error);
    } finally {
      ticking = false;
    }
  }

  async function onMessage(message: Message) {
    if (!message.inGuild() || message.author.bot || message.webhookId || message.system) return;
    const now = Date.now();
    const key = `${message.guildId}:${message.author.id}`;
    if (now - (recentChats.get(key) ?? 0) < ACTIONS.chat.cooldown) return;
    recentChats.set(key, now);
    try {
      const result = await service.care(message.guildId, message.author.id, 'chat', now);
      if (result.kind === 'done' && result.evolvedTo) await announceEvolution(message.guild, result.pet, result.evolvedTo);
    } catch (error) {
      console.error('Could not count a chat message', error);
    }
  }

  async function announceEvolution(guild: Guild, pet: Pet, stage: Stage) {
    const channel = guild.channels.cache.get(pet.channelId);
    if (!channel?.isSendable()) return;
    await channel.send(evolutionText(pet, stage)).catch((error) => console.error('Could not announce evolution', error));
  }

  async function onInteraction(interaction: Interaction) {
    if (!interaction.inCachedGuild()) return;
    if (!interaction.isChatInputCommand() && !interaction.isButton()) return;
    try {
      if (interaction.isButton()) await onButton(interaction);
      else await onCommand(interaction);
    } catch (error) {
      console.error('Interaction failed', error);
      const reply = { content: 'Có lỗi rồi, bạn thử lại sau nhé.', flags: MessageFlags.Ephemeral } as const;
      const sent = interaction.deferred || interaction.replied ? interaction.followUp(reply) : interaction.reply(reply);
      await sent.catch(() => {});
    }
  }

  async function onCommand(interaction: ChatInputCommandInteraction<'cached'>) {
    const { commandName, guildId } = interaction;
    if (commandName === 'nhanpet') return adopt(interaction);

    await interaction.deferReply();
    const now = Date.now();
    const pet = await service.getPet(guildId, now);
    if (!pet) return void (await interaction.editReply(NO_PET));

    if (commandName === 'pet') {
      await interaction.editReply(petView(pet, now));
    } else if (commandName === 'toppet') {
      await interaction.editReply(topView(pet, await service.top(guildId)));
    } else if (commandName === 'doiten') {
      const name = parseName(interaction.options.getString('ten', true));
      if (!name) return void (await interaction.editReply(NAME_RULE));
      await service.rename(guildId, name);
      await interaction.editReply(
        `**${petName(pet)}** từ giờ tên là **${petName({ ...pet, name })}**. Tên kênh sẽ đổi theo sau ít phút.`,
      );
    }
  }

  async function adopt(interaction: ChatInputCommandInteraction<'cached'>) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { guild, guildId, options } = interaction;
    const name = parseName(options.getString('ten', true));
    if (!name) return void (await interaction.editReply(NAME_RULE));

    const channel = await guild.channels.fetch(options.getChannel('kenh', true).id).catch(() => null);
    if (channel?.type !== ChannelType.GuildText) {
      return void (await interaction.editReply('Mình không thấy kênh đó. Cấp quyền View Channel cho bot rồi thử lại nhé.'));
    }
    const me = guild.members.me ?? (await guild.members.fetchMe());
    const keys = Object.keys(REQUIRED_PERMISSIONS) as (keyof typeof REQUIRED_PERMISSIONS)[];
    const missing = channel.permissionsFor(me).missing(keys) as typeof keys;
    if (missing.length > 0) {
      const list = missing.map((key) => REQUIRED_PERMISSIONS[key]).join(', ');
      return void (await interaction.editReply(`Bot còn thiếu quyền trong ${channel}: **${list}**. Cấp xong thì chạy lại lệnh nhé.`));
    }

    const now = Date.now();
    let pet = await service.adopt(guildId, name, channel.id, options.getInteger('songuoidove') ?? DEFAULT_COAXERS, now);
    let answer = `Xong! Bé mới đã dọn vào ${channel}.`;
    if (!pet) {
      pet = await service.getPet(guildId, now);
      if (!pet) throw new Error('Pet disappeared during adoption');
      if (guild.channels.cache.has(pet.channelId)) {
        return void (await interaction.editReply(`Server đã có **${petName(pet)}** ở <#${pet.channelId}> rồi, mỗi server một bé thôi.`));
      }
      await service.moveTo(guildId, channel.id);
      answer = `Kênh cũ bị xóa nên **${petName(pet)}** dọn sang ${channel}, tên và chỉ số giữ nguyên.`;
    }
    await channel.send(petView(pet, now, `**${petName(pet)}** đã về nhà mới. Cả server cùng nuôi nhé!`));
    await interaction.editReply(answer);
    void tick();
  }

  async function onButton(interaction: ButtonInteraction<'cached'>) {
    const { customId, guildId, user } = interaction;
    await interaction.deferUpdate();
    const now = Date.now();
    const whisper = (content: string) => interaction.followUp({ content, flags: MessageFlags.Ephemeral });
    // Shows the current pet, so a stale message also gets the right buttons.
    const refresh = async (pet: Pet | null, note?: string) => {
      if (pet) await interaction.editReply(petView(pet, now, note));
    };

    if (customId === BUTTONS.coax) {
      const result = await service.coax(guildId, user.id, now);
      if (result.kind === 'noPet') return void (await whisper(NO_PET));
      const name = `**${petName(result.pet)}**`;
      await refresh(result.pet, {
        returned: `${user} dỗ khéo quá, ${name} chịu về rồi!`,
        waiting: `${user} đang dỗ ${name} về.`,
        alreadyAsked: undefined,
        notAway: undefined,
      }[result.kind]);
      if (result.kind === 'alreadyAsked') await whisper('Bạn dỗ rồi, rủ thêm người khác đi.');
      if (result.kind === 'notAway') await whisper('Nó đang ở nhà mà.');
      return;
    }

    const action = customId === BUTTONS.feed ? 'feed' : customId === BUTTONS.stroke ? 'stroke' : null;
    if (!action) return;
    const result = await service.care(guildId, user.id, action, now);
    if (result.kind === 'done') {
      await refresh(result.pet, action === 'feed' ? `${user} vừa cho ăn. Ngon!` : `${user} vừa vuốt ve. Phê!`);
      if (result.evolvedTo) await announceEvolution(interaction.guild, result.pet, result.evolvedTo);
    } else if (result.kind === 'noPet') {
      await whisper(NO_PET);
    } else {
      await refresh(await service.getPet(guildId, now));
      await whisper(result.kind === 'cooldown' ? cooldownText(result.readyAt) : REFUSAL_TEXT[result.reason]);
    }
  }

  return {
    login: (token: string) => client.login(token),
    async stop() {
      clearInterval(timer);
      await client.destroy();
    },
  };
}
