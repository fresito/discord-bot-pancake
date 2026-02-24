const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannit un utilisateur')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('L\'utilisateur à bannir')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('La raison du bannissement')
        .setRequired(false)),
  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'Aucune raison spécifiée';
    const guildId = interaction.guild.id;
    const db = interaction.client.db;

    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (member && !member.bannable) {
      return await interaction.reply({ content: 'Je ne peux pas bannir cet utilisateur.', ephemeral: true });
    }

    try {
      await interaction.guild.bans.create(user.id, { reason });

      // Reset warns on ban
      db.prepare('UPDATE users SET warns = 0 WHERE id = ?').run(user.id);

      // Log the action
      db.prepare('INSERT INTO logs (guild_id, user_id, action, reason, timestamp) VALUES (?, ?, ?, ?, ?)').run(
        guildId, user.id, 'ban', reason, Date.now()
      );

      // Get guild config
      const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);

      // Send log to log channel
      if (config.log_channel) {
        const logChannel = interaction.guild.channels.cache.get(config.log_channel);
        if (logChannel) {
          const embed = new EmbedBuilder()
            .setTitle('Bannissement')
            .setColor(0xff0000)
            .addFields(
              { name: 'Utilisateur', value: `${user.tag} (${user.id})`, inline: true },
              { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
              { name: 'Raison', value: reason, inline: false }
            )
            .setTimestamp();
          await logChannel.send({ embeds: [embed] });
        }
      }

      await interaction.reply(`Utilisateur ${user.tag} banni. Raison: ${reason}`);
    } catch (error) {
      console.error('Erreur lors du bannissement:', error);
      await interaction.reply({ content: 'Erreur lors du bannissement de l\'utilisateur.', ephemeral: true });
    }
  },
};