import * as emailjs from '@emailjs/browser';

let inited = false;
let config = { publicKey: '', serviceId: '', templateId: '' };

export async function initEmailJS(keyOrConfig) {
  if (typeof keyOrConfig === 'string') {
    config = { publicKey: keyOrConfig, serviceId: '', templateId: '' };
  } else if (keyOrConfig && keyOrConfig.publicKey) {
    config = keyOrConfig;
  }
  if (config.publicKey && !inited) {
    emailjs.init({ publicKey: config.publicKey });
    inited = true;
  }
}

export async function sendTicketEmail(event, ticket, comment) {
  if (!config.publicKey || !config.serviceId || !config.templateId) return;
  if (!inited) await initEmailJS(config);
  const templateParams = {
    event,
    ticket_id: ticket?.id,
    ticket_title: ticket?.title,
    ticket_description: ticket?.description || '',
    ticket_status: ticket?.status,
    ticket_priority: ticket?.priority || '',
    ticket_assignee: ticket?.assignee_name || '',
    comment_content: comment?.content || '',
    comment_user: comment?.user_name || '',
  };
  try {
    await emailjs.send(config.serviceId, config.templateId, templateParams);
  } catch (e) {
    console.warn('EmailJS send failed', e);
  }
}
