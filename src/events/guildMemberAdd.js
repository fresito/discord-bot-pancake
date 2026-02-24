const { Events, EmbedBuilder } = require('discord.js');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    const db = member.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(member.guild.id);

    if (!config) return;

    // Auto role
    if (config.auto_role) {
      const role = member.guild.roles.cache.get(config.auto_role);
      if (role) {
        try {
          await member.roles.add(role);
        } catch (error) {
          console.error('Erreur lors de l\'ajout du rôle automatique:', error);
        }
      }
    }

    // Welcome message
    if (config.welcome_channel && config.welcome_message) {
      const channel = member.guild.channels.cache.get(config.welcome_channel);
      if (channel) {
        const message = config.welcome_message.replace('{user}', member.toString());
        const embed = new EmbedBuilder()
          .setTitle('Bienvenue !')
          .setDescription(message)
          .setColor(0x00ff00)
          .setThumbnail(member.user.displayAvatarURL())
          .setTimestamp();
        await channel.send({ embeds: [embed] });
      }
    }

    // Log join
    if (config.log_channel) {
      const logChannel = member.guild.channels.cache.get(config.log_channel);
      if (logChannel) {
        const embed = new EmbedBuilder()
          .setTitle('Utilisateur rejoint')
          .setColor(0x00ff00)
          .addFields(
            { name: 'Utilisateur', value: `${member.user.tag} (${member.user.id})`, inline: true },
            { name: 'Date de création du compte', value: member.user.createdAt.toLocaleDateString('fr-FR'), inline: true }
          )
          .setThumbnail(member.user.displayAvatarURL())
          .setTimestamp();
        await logChannel.send({ embeds: [embed] });
      }
    }
  },
};