const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const ms = require('ms');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Mute un utilisateur')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('L\'utilisateur à muter')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('duration')
        .setDescription('Durée du mute (ex: 1h, 30m, 1d)')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('La raison du mute')
        .setRequired(false)),
  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const duration = interaction.options.getString('duration');
    const reason = interaction.options.getString('reason') || 'Aucune raison spécifiée';
    const guildId = interaction.guild.id;
    const db = interaction.client.db;

    const member = await interaction.guild.members.fetch(user.id);
    if (!member) {
      return await interaction.reply({ content: 'Utilisateur introuvable dans ce serveur.', ephemeral: true });
    }

    const durationMs = ms(duration);
    if (!durationMs) {
      return await interaction.reply({ content: 'Durée invalide. Utilisez un format comme 1h, 30m, 1d.', ephemeral: true });
    }

    const mutedUntil = Date.now() + durationMs;

    try {
      await member.timeout(durationMs, reason);

      // Update database
      db.prepare('UPDATE users SET muted_until = ? WHERE id = ?').run(mutedUntil, user.id);

      // Log the action
      db.prepare('INSERT INTO logs (guild_id, user_id, action, reason, timestamp) VALUES (?, ?, ?, ?, ?)').run(
        guildId, user.id, 'mute', reason, Date.now()
      );

      // Get guild config
      const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);

      // Send log to log channel
      if (config.log_channel) {
        const logChannel = interaction.guild.channels.cache.get(config.log_channel);
        if (logChannel) {
          const embed = new EmbedBuilder()
            .setTitle('Mute')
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

      await interaction.reply(`Utilisateur ${user.tag} muté pour ${duration}. Raison: ${reason}`);
    } catch (error) {
      console.error('Erreur lors du mute:', error);
      await interaction.reply({ content: 'Erreur lors du mute de l\'utilisateur.', ephemeral: true });
    }
  },
};