const { Events, EmbedBuilder } = require('discord.js');

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member) {
    const db = member.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(member.guild.id);

    if (!config || !config.log_channel) return;

    const logChannel = member.guild.channels.cache.get(config.log_channel);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setTitle('Utilisateur quitté')
        .setColor(0xff0000)
        .addFields(
          { name: 'Utilisateur', value: `${member.user.tag} (${member.user.id})`, inline: true }
        )
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();
      await logChannel.send({ embeds: [embed] });
    }
  },
};