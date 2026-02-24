const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulse un utilisateur')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('L\'utilisateur à expulser')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('La raison de l\'expulsion')
        .setRequired(false)),
  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'Aucune raison spécifiée';
    const guildId = interaction.guild.id;
    const db = interaction.client.db;

    const member = await interaction.guild.members.fetch(user.id);
    if (!member) {
      return await interaction.reply({ content: 'Utilisateur introuvable dans ce serveur.', ephemeral: true });
    }

    if (!member.kickable) {
      return await interaction.reply({ content: 'Je ne peux pas expulser cet utilisateur.', ephemeral: true });
    }

    try {
      await member.kick(reason);

      // Log the action
      db.prepare('INSERT INTO logs (guild_id, user_id, action, reason, timestamp) VALUES (?, ?, ?, ?, ?)').run(
        guildId, user.id, 'kick', reason, Date.now()
      );

      // Get guild config
      const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);

      // Send log to log channel
      if (config.log_channel) {
        const logChannel = interaction.guild.channels.cache.get(config.log_channel);
        if (logChannel) {
          const embed = new EmbedBuilder()
            .setTitle('Expulsion')
            .setColor(0xffa500)
            .addFields(
              { name: 'Utilisateur', value: `${user.tag} (${user.id})`, inline: true },
              { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
              { name: 'Raison', value: reason, inline: false }
            )
            .setTimestamp();
          await logChannel.send({ embeds: [embed] });
        }
      }

      await interaction.reply(`Utilisateur ${user.tag} expulsé. Raison: ${reason}`);
    } catch (error) {
      console.error('Erreur lors de l\'expulsion:', error);
      await interaction.reply({ content: 'Erreur lors de l\'expulsion de l\'utilisateur.', ephemeral: true });
    }
  },
};