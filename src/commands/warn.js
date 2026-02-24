const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Avertit un utilisateur')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(option =>
      option.setName('user')
        .setDescription('L\'utilisateur à avertir')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('La raison de l\'avertissement')
        .setRequired(false)),
  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'Aucune raison spécifiée';
    const guildId = interaction.guild.id;
    const db = interaction.client.db;

    // Get user data
    let userData = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    if (!userData) {
      db.prepare('INSERT INTO users (id) VALUES (?)').run(user.id);
      userData = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    }

    // Increment warns
    const newWarns = userData.warns + 1;
    db.prepare('UPDATE users SET warns = ? WHERE id = ?').run(newWarns, user.id);

    // Get guild config
    const config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);

    // Log the action
    db.prepare('INSERT INTO logs (guild_id, user_id, action, reason, timestamp) VALUES (?, ?, ?, ?, ?)').run(
      guildId, user.id, 'warn', reason, Date.now()
    );

    // Check if max warns reached
    if (newWarns >= config.max_warns) {
      // Auto ban or mute
      try {
        await interaction.guild.members.ban(user, { reason: `Auto-sanction: ${config.max_warns} avertissements atteints` });
        db.prepare('UPDATE users SET warns = 0 WHERE id = ?').run(user.id);
        db.prepare('INSERT INTO logs (guild_id, user_id, action, reason, timestamp) VALUES (?, ?, ?, ?, ?)').run(
          guildId, user.id, 'auto_ban', `Auto-sanction après ${config.max_warns} avertissements`, Date.now()
        );
      } catch (error) {
        console.error('Erreur lors du ban automatique:', error);
      }
    }

    // Send log to log channel
    if (config.log_channel) {
      const logChannel = interaction.guild.channels.cache.get(config.log_channel);
      if (logChannel) {
        const embed = new EmbedBuilder()
          .setTitle('Avertissement')
          .setColor(0xffa500)
          .addFields(
            { name: 'Utilisateur', value: `${user.tag} (${user.id})`, inline: true },
            { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
            { name: 'Raison', value: reason, inline: false },
            { name: 'Avertissements totaux', value: newWarns.toString(), inline: true }
          )
          .setTimestamp();
        await logChannel.send({ embeds: [embed] });
      }
    }

    await interaction.reply(`Utilisateur ${user.tag} averti. Raison: ${reason}. Avertissements totaux: ${newWarns}`);
  },
};