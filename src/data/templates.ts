import type { TemplateKey } from '../types';

// Patient-facing WhatsApp messages. {curly} words are filled in automatically.
export const defaultTemplates: Record<TemplateKey, { en: string; ta: string }> = {
  prep: {
    en: 'Hi {name}, your {tests} test at {lab} is {day} at {time}.\n{prep}',
    ta: 'வணக்கம் {name}, {lab}-இல் உங்கள் {tests} பரிசோதனை {day} {time} மணிக்கு உள்ளது.\n{prep}',
  },
  fastingCheck: {
    en: 'Good morning {name}! Before your {tests} test today: are you still fasting?\nReply 1 = Yes, 2 = No.',
    ta: 'காலை வணக்கம் {name}! இன்றைய {tests} பரிசோதனைக்கு முன்: நீங்கள் இன்னும் வெறும் வயிற்றில் இருக்கிறீர்களா?\nஆம் என்றால் 1, இல்லை என்றால் 2 என பதிலளிக்கவும்.',
  },
  ready: {
    en: 'Thank you {name}! You are all set. See you at {time}.',
    ta: 'நன்றி {name}! நீங்கள் தயார். {time} மணிக்கு சந்திப்போம்.',
  },
  notFasting: {
    en: 'No problem, {name}. This test needs an empty stomach, so we have moved it to tomorrow at {time}. Please do not eat after 10 PM tonight.',
    ta: 'பரவாயில்லை {name}. இந்த பரிசோதனைக்கு வெறும் வயிறு அவசியம், எனவே நாளை {time} மணிக்கு மாற்றியுள்ளோம். இன்று இரவு 10 மணிக்குப் பிறகு எதுவும் உண்ண வேண்டாம்.',
  },
  waitlistOffer: {
    en: 'Hi {name}, a {time} slot for {tests} has opened today at {lab}. If you are fasting and can come, reply YES.',
    ta: 'வணக்கம் {name}, இன்று {lab}-இல் {time} மணிக்கு {tests} பரிசோதனைக்கு நேரம் கிடைத்துள்ளது. நீங்கள் வெறும் வயிற்றில் இருந்து வர முடிந்தால் YES என பதிலளிக்கவும்.',
  },
  waitlistBooked: {
    en: 'Great, {name}! You are booked for {tests} today at {time}.',
    ta: 'நன்று {name}! இன்று {time} மணிக்கு {tests} பரிசோதனைக்கு உங்கள் நேரம் உறுதி செய்யப்பட்டது.',
  },
  criticalNotice: {
    en: 'Hi {name}, your report from {lab} is ready. {doctor}\'s clinic will contact you today.',
    ta: 'வணக்கம் {name}, {lab}-இலிருந்து உங்கள் அறிக்கை தயாராக உள்ளது. {doctor} அவர்களின் மருத்துவமனை இன்று உங்களைத் தொடர்பு கொள்ளும்.',
  },
  criticalRelease: {
    en: 'Hi {name}, {doctor} has reviewed your report. Please follow the advice from {doctor}\'s clinic. Your report is attached.',
    ta: 'வணக்கம் {name}, {doctor} உங்கள் அறிக்கையைப் பார்வையிட்டார். {doctor} அவர்களின் மருத்துவமனை வழங்கும் ஆலோசனையைப் பின்பற்றவும். உங்கள் அறிக்கை இணைக்கப்பட்டுள்ளது.',
  },
  borderline: {
    en: 'Hi {name}, your report from {lab} is ready.\n{findings}\nPlease show this report to {doctor}. Report attached.',
    ta: 'வணக்கம் {name}, {lab}-இலிருந்து உங்கள் அறிக்கை தயாராக உள்ளது.\n{findings}\nஇந்த அறிக்கையை {doctor} அவர்களிடம் காட்டவும். அறிக்கை இணைக்கப்பட்டுள்ளது.',
  },
  normal: {
    en: 'Hi {name}, your report from {lab} is ready. All values are within the normal range. Report attached.',
    ta: 'வணக்கம் {name}, {lab}-இலிருந்து உங்கள் அறிக்கை தயாராக உள்ளது. அனைத்து அளவுகளும் சாதாரண வரம்பில் உள்ளன. அறிக்கை இணைக்கப்பட்டுள்ளது.',
  },
  fallback: {
    en: 'Thank you, {name}. Our lab team has received your message and will get back to you.',
    ta: 'நன்றி {name}. உங்கள் செய்தி எங்கள் ஆய்வக குழுவுக்கு கிடைத்தது. விரைவில் தொடர்பு கொள்வோம்.',
  },
};

export const templateLabels: Record<TemplateKey, string> = {
  prep: 'Prep reminder (evening before)',
  fastingCheck: 'Fasting check (morning)',
  ready: 'Reply 1 — patient is fasting',
  notFasting: 'Reply 2 — test moved to tomorrow',
  waitlistOffer: 'Waitlist slot offer',
  waitlistBooked: 'Waitlist slot confirmed',
  criticalNotice: 'Critical — sent to patient straight away (no values)',
  criticalRelease: 'Critical — sent after doctor replies OK',
  borderline: 'Borderline — sent after doctor replies OK',
  normal: 'Normal — sent to patient straight away',
  fallback: 'Reply the system does not understand',
};
