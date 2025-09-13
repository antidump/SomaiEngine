import { Message, EmbedBuilder, ThreadChannel } from 'discord.js';
import axios from 'axios';

const API_BASE_URL = process.env.API_SERVICE_URL || 'http://localhost:8000';

export async function messageHandler(message: Message): Promise<void> {
  // Ignore bot messages
  if (message.author.bot) return;

  // Check if message mentions the bot or starts with "Somai,"
  const botMention = message.mentions.has(message.client.user!);
  const startsWithSomai = message.content.toLowerCase().startsWith('somai,');
  
  if (!botMention && !startsWithSomai) return;

  try {
    // Extract the actual question
    let question = message.content;
    if (startsWithSomai) {
      question = question.substring(6).trim(); // Remove "Somai," prefix
    } else if (botMention) {
      // Remove bot mention from the question
      question = question.replace(`<@${message.client.user!.id}>`, '').trim();
    }

    if (!question) {
      await message.reply('Hi! I\'m Somai, your Somnia blockchain assistant. What would you like to know?');
      return;
    }

    // Create a thread for the conversation
    let thread: ThreadChannel;
    
    if (message.channel.isThread()) {
      thread = message.channel;
    } else if (message.channel.isTextBased() && 'threads' in message.channel) {
      try {
        thread = await message.startThread({
          name: `Somai: ${question.substring(0, 50)}${question.length > 50 ? '...' : ''}`,
          autoArchiveDuration: 1440, // 24 hours
          reason: 'Somai AI Assistant conversation'
        });
      } catch (error) {
        console.error('Failed to create thread:', error);
        // Fallback to replying in the channel
        await handleDirectReply(message, question);
        return;
      }
    } else {
      // Direct message or channel that doesn't support threads
      await handleDirectReply(message, question);
      return;
    }

    // Send typing indicator
    await thread.sendTyping();

    // Call the API to get the response
    const response = await callChatAPI(question);

    // Create embed for the response
    const embed = new EmbedBuilder()
      .setColor(0x3B82F6) // Blue color matching the UI
      .setAuthor({
        name: 'Somai - Somnia AI Assistant',
        iconURL: 'https://via.placeholder.com/32x32/3B82F6/FFFFFF?text=S'
      })
      .setDescription(response.content)
      .setTimestamp()
      .setFooter({
        text: `Powered by ${response.metadata.model}`
      });

    // Add sources if available
    if (response.metadata.sources && response.metadata.sources.length > 0) {
      const sourcesText = response.metadata.sources
        .map((source: any, index: number) => `${index + 1}. [${source.title}](${source.url})`)
        .join('\n');
      
      embed.addFields({
        name: '📚 Sources',
        value: sourcesText,
        inline: false
      });
    }

    // Send the response in the thread
    await thread.send({
      content: `<@${message.author.id}>`,
      embeds: [embed]
    });

  } catch (error) {
    console.error('Error handling message:', error);
    
    const errorEmbed = new EmbedBuilder()
      .setColor(0xEF4444) // Red color for errors
      .setAuthor({
        name: 'Somai - Error',
        iconURL: 'https://via.placeholder.com/32x32/EF4444/FFFFFF?text=!'
      })
      .setDescription('Sorry, I encountered an error while processing your question. Please try again later.')
      .setTimestamp();

    if (message.channel.isThread()) {
      await message.channel.send({
        content: `<@${message.author.id}>`,
        embeds: [errorEmbed]
      });
    } else {
      await message.reply({ embeds: [errorEmbed] });
    }
  }
}

async function handleDirectReply(message: Message, question: string): Promise<void> {
  try {
    // Send typing indicator if channel supports it
    if ('sendTyping' in message.channel) {
      await message.channel.sendTyping();
    }
    
    const response = await callChatAPI(question);
    
    const embed = new EmbedBuilder()
      .setColor(0x3B82F6)
      .setAuthor({
        name: 'Somai - Somnia AI Assistant',
        iconURL: 'https://via.placeholder.com/32x32/3B82F6/FFFFFF?text=S'
      })
      .setDescription(response.content)
      .setTimestamp()
      .setFooter({
        text: `Powered by ${response.metadata.model}`
      });

    if (response.metadata.sources && response.metadata.sources.length > 0) {
      const sourcesText = response.metadata.sources
        .map((source: any, index: number) => `${index + 1}. [${source.title}](${source.url})`)
        .join('\n');
      
      embed.addFields({
        name: '📚 Sources',
        value: sourcesText,
        inline: false
      });
    }

    await message.reply({ embeds: [embed] });
  } catch (error) {
    console.error('Error in direct reply:', error);
    await message.reply('Sorry, I encountered an error while processing your question. Please try again later.');
  }
}

async function callChatAPI(question: string): Promise<any> {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/chat`, {
      message: question,
      mode: 'auto'
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000 // 30 second timeout
    });

    return response.data;
  } catch (error) {
    console.error('API call failed:', error);
    throw new Error('Failed to get response from API');
  }
}
