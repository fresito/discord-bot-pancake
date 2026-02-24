require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Simple JSON database
class JSONDatabase {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = {};
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        this.data = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      }
    } catch (error) {
      console.error('Erreur lors du chargement de la base de données:', error);
    }
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de la base de données:', error);
    }
  }

  get(table, key) {
    return this.data[table]?.[key] || null;
  }

  set(table, key, value) {
    if (!this.data[table]) this.data[table] = {};
    this.data[table][key] = value;
    this.save();
  }

  update(table, key, updates) {
    const existing = this.get(table, key) || {};
    const updated = { ...existing, ...updates };
    this.set(table, key, updated);
  }

  insert(table, key, value) {
    this.set(table, key, value);
  }

  prepare(query) {
    // Mock prepare for compatibility
    return {
      get: (...params) => {
        const id = params[0];
        if (query.includes('guilds WHERE id = ?')) return this.get('guilds', id);
        if (query.includes('users WHERE id = ?')) return this.get('users', id);
        return null;
      },
      run: (...params) => {
        if (query.includes('INSERT INTO guilds')) {
          const [id] = params;
          this.insert('guilds', id, { id, prefix: '!', anti_raid_enabled: 1, anti_spam_enabled: 1, anti_nuke_enabled: 1, max_warns: 3 });
        }
        else if (query.includes('INSERT INTO users')) {
          const [id] = params;
          this.insert('users', id, { id, warns: 0 });
        }
        else if (query.includes('INSERT INTO logs')) {
          const [guild_id, user_id, action, reason, timestamp] = params;
          const logs = this.get('logs', 'all') || [];
          logs.push({ guild_id, user_id, action, reason, timestamp });
          this.set('logs', 'all', logs);
        }
        else if (query.includes('UPDATE guilds SET')) {
          const updates = {};
          if (query.includes('log_channel')) updates.log_channel = params[0];
          else if (query.includes('welcome_channel')) updates.welcome_channel = params[0];
          else if (query.includes('welcome_message')) updates.welcome_message = params[0];
          else if (query.includes('auto_role')) updates.auto_role = params[0];
          else if (query.includes('max_warns')) updates.max_warns = params[0];
          else if (query.includes('anti_raid_enabled')) updates.anti_raid_enabled = params[0];
          else if (query.includes('anti_spam_enabled')) updates.anti_spam_enabled = params[0];
          else if (query.includes('anti_nuke_enabled')) updates.anti_nuke_enabled = params[0];
          this.update('guilds', params[1], updates);
        }
        else if (query.includes('UPDATE users SET')) {
          const updates = {};
          if (query.includes('warns')) updates.warns = params[0];
          else if (query.includes('muted_until')) updates.muted_until = params[0];
          else if (query.includes('banned_until')) updates.banned_until = params[0];
          this.update('users', params[1], updates);
        }
      }
    };
  }

  exec(sql) {
    // Mock exec for table creation
  }
}

const db = new JSONDatabase('./database.json');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildBans,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

client.commands = new Collection();
client.db = db;

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command);
  } else {
    console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
  }
}

// Load events
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const event = require(filePath);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}

client.login(process.env.DISCORD_TOKEN);