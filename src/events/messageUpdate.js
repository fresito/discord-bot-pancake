const { Events, EmbedBuilder } = require('discord.js');

module.exports = {
  name: Events.MessageUpdate,
  async execute(oldMessage, newMessage) {
    if (!oldMessage.guild || oldMessage.author.bot || oldMessage.content === newMessage.content) return;

    const db = newMessage.client.db;
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(newMessage.guild.id);

    if (!config || !config.log_channel) return;

    const logChannel = newMessage.guild.channels.cache.get(config.log_channel);
    if (logChannel) {
      const embed = new EmbedBuilder()
        .setTitle('Message édité')
        .setColor(0x0000ff)
        .addFields(
          { name: 'Auteur', value: `${newMessage.author.tag} (${newMessage.author.id})`, inline: true },
          { name: 'Canal', value: `${newMessage.channel}`, inline: true },
          { name: 'Ancien contenu', value: oldMessage.content || 'Contenu vide', inline: false },
          { name: 'Nouveau contenu', value: newMessage.content || 'Contenu vide', inline: false }
        )
        .setTimestamp();
      await logChannel.send({ embeds: [embed] });
    }
  },
};