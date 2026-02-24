const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configure le bot pour ce serveur')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('log_channel')
        .setDescription('Définit le canal de logs')
        .addChannelOption(option =>
          option.setName('channel')
            .setDescription('Le canal pour les logs')
            .setRequired(true)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('welcome_channel')
        .setDescription('Définit le canal de bienvenue')
        .addChannelOption(option =>
          option.setName('channel')
            .setDescription('Le canal pour les messages de bienvenue')
            .setRequired(true)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('welcome_message')
        .setDescription('Définit le message de bienvenue')
        .addStringOption(option =>
          option.setName('message')
            .setDescription('Le message de bienvenue (utilisez {user} pour mentionner l\'utilisateur)')
            .setRequired(true)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('auto_role')
        .setDescription('Définit le rôle automatique')
        .addRoleOption(option =>
          option.setName('role')
            .setDescription('Le rôle à donner automatiquement')
            .setRequired(true)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('max_warns')
        .setDescription('Définit le nombre maximum d\'avertissements avant sanction automatique')
        .addIntegerOption(option =>
          option.setName('number')
            .setDescription('Nombre maximum d\'avertissements')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(10)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('toggle_anti_raid')
        .setDescription('Active/désactive l\'anti-raid'))
    .addSubcommand(subcommand =>
      subcommand
        .setName('toggle_anti_spam')
        .setDescription('Active/désactive l\'anti-spam'))
    .addSubcommand(subcommand =>
      subcommand
        .setName('toggle_anti_nuke')
        .setDescription('Active/désactive l\'anti-nuke')),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const db = interaction.client.db;

    // Get current config
    let config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);
    if (!config) {
      db.prepare('INSERT INTO guilds (id) VALUES (?)').run(guildId);
      config = db.prepare('SELECT * FROM guilds WHERE id = ?').get(guildId);
    }

    switch (subcommand) {
      case 'log_channel':
        const logChannel = interaction.options.getChannel('channel');
        db.prepare('UPDATE guilds SET log_channel = ? WHERE id = ?').run(logChannel.id, guildId);
        await interaction.reply(`Canal de logs défini sur ${logChannel}`);
        break;
      case 'welcome_channel':
        const welcomeChannel = interaction.options.getChannel('channel');
        db.prepare('UPDATE guilds SET welcome_channel = ? WHERE id = ?').run(welcomeChannel.id, guildId);
        await interaction.reply(`Canal de bienvenue défini sur ${welcomeChannel}`);
        break;
      case 'welcome_message':
        const message = interaction.options.getString('message');
        db.prepare('UPDATE guilds SET welcome_message = ? WHERE id = ?').run(message, guildId);
        await interaction.reply(`Message de bienvenue défini sur: ${message}`);
        break;
      case 'auto_role':
        const role = interaction.options.getRole('role');
        db.prepare('UPDATE guilds SET auto_role = ? WHERE id = ?').run(role.id, guildId);
        await interaction.reply(`Rôle automatique défini sur ${role}`);
        break;
      case 'max_warns':
        const maxWarns = interaction.options.getInteger('number');
        db.prepare('UPDATE guilds SET max_warns = ? WHERE id = ?').run(maxWarns, guildId);
        await interaction.reply(`Nombre maximum d'avertissements défini sur ${maxWarns}`);
        break;
      case 'toggle_anti_raid':
        const newAntiRaid = config.anti_raid_enabled ? 0 : 1;
        db.prepare('UPDATE guilds SET anti_raid_enabled = ? WHERE id = ?').run(newAntiRaid, guildId);
        await interaction.reply(`Anti-raid ${newAntiRaid ? 'activé' : 'désactivé'}`);
        break;
      case 'toggle_anti_spam':
        const newAntiSpam = config.anti_spam_enabled ? 0 : 1;
        db.prepare('UPDATE guilds SET anti_spam_enabled = ? WHERE id = ?').run(newAntiSpam, guildId);
        await interaction.reply(`Anti-spam ${newAntiSpam ? 'activé' : 'désactivé'}`);
        break;
      case 'toggle_anti_nuke':
        const newAntiNuke = config.anti_nuke_enabled ? 0 : 1;
        db.prepare('UPDATE guilds SET anti_nuke_enabled = ? WHERE id = ?').run(newAntiNuke, guildId);
        await interaction.reply(`Anti-nuke ${newAntiNuke ? 'activé' : 'désactivé'}`);
        break;
    }
  },
};