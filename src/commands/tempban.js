const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const ms = require('ms');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tempban')
    .setDescription('Bannit temporairement un utilisateur')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('L\'utilisateur à bannir temporairement')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('duration')
        .setDescription('Durée du bannissement (ex: 1h, 1d, 1w)')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('La raison du bannissement')
        .setRequired(false)),
  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const duration = interaction.options.getString('duration');
    const reason = interaction.options.getString('reason') || 'Aucune raison spécifiée';
    const guildId = interaction.guild.id;
    const db = interaction.client.db;

    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (member && !member.bannable) {
      return await interaction.reply({ content: 'Je ne peux pas bannir cet utilisateur.', ephemeral: true });
    }

    const durationMs = ms(duration);
    if (!durationMs) {
      return await interaction.reply({ content: 'Durée invalide. Utilisez un format comme 1h, 1d, 1w.', ephemeral: true });
    }

    const bannedUntil = Date.now() + durationMs;

    try {
      await interaction.guild.bans.create(user.id, { reason });

      // Update database
      db.prepare('UPDATE users SET banned_until = ? WHERE id = ?').run(bannedUntil, user.id);

      // Log the action
      db.prepare('INSERT INTO logs (guild_id, user_id, action, reason, timestamp) VALUES (?, ?, ?, ?, ?)').run(
        guildId, user.id, 'tempban', reason, Date.now()
      );

      // Get guild config
      const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);

      // Send log to log channel
      if (config.log_channel) {
        const logChannel = interaction.guild.channels.cache.get(config.log_channel);
        if (logChannel) {
          const embed = new EmbedBuilder()
            .setTitle('Bannissement Temporaire')
            .setColor(0xff0000)
            .addFields(
              { name: 'Utilisateur', value: `${user.tag} (${user.id})`, inline: true },
              { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
              { name: 'Durée', value: duration, inline: true },
              { name: 'Raison', value: reason, inline: false }
            )
            .setTimestamp();
          await logChannel.send({ embeds: [embed] });
        }
      }

      await interaction.reply(`Utilisateur ${user.tag} banni temporairement pour ${duration}. Raison: ${reason}`);
    } catch (error) {
      console.error('Erreur lors du bannissement temporaire:', error);
      await interaction.reply({ content: 'Erreur lors du bannissement temporaire de l\'utilisateur.', ephemeral: true });
    }
  },
};