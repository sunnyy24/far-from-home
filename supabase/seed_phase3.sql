-- ============================================================
-- FAR FROM HOME - Phase 3 Seed Data (Demo Content)
-- ============================================================
-- Clearly labelled demo communities, events, reviewed language
-- phrases, conversation dialogues, and support FAQs.

insert into public.communities (
  slug, name, description, category, country_id, university_id, is_private, is_demo_content
)
select
  cm.slug, cm.name, cm.description, cm.category, c.id, u.id, cm.is_private, true
from (
  values
    ('intl-students-lpu', 'International Students at LPU (Demo)', 'Peer circle for international students arriving at Lovely Professional University — hostel tips, orientation help, and weekend meetups.', 'Campus Life', 'IN', 'Lovely Professional University', false),
    ('nigerian-students-india', 'Nigerian Students in India (Demo)', 'Supportive circle for Nigerian students across Indian campuses sharing recipes, travel advice, and welcoming arrivals.', 'Cultural Community', 'IN', null, false),
    ('tech-and-coding', 'Technology & Coding Peers (Demo)', 'Hackathons, CSE coursework study sessions, and collaborative project building across campuses.', 'Academics & Tech', null, null, false),
    ('football-and-sports', 'Football & Campus Sports (Demo)', 'Five-a-side evening matches, inter-hostel tournaments, and morning running groups.', 'Sports', null, null, false),
    ('travel-and-exploration', 'Travel & Exploration Circle (Demo)', 'Group day trips, affordable rail planning, and cultural heritage visits.', 'Travel', null, null, false),
    ('cultural-exchange', 'Global Cultural Exchange (Demo)', 'Celebrate music, food, and festivals from Nigeria, India, the UK, Canada, and Germany.', 'Culture', null, null, false),
    ('language-practice', 'Campus Language Practice (Demo)', 'Friendly weekly practice rooms for Hindi, English, French, and German.', 'Language', null, null, false),
    ('lpu-mentors-private', 'LPU Arrival Mentors Circle (Private Demo)', 'Private peer-mentor coordination group — join the community to view and post.', 'Mentorship', 'IN', 'Lovely Professional University', true)
) as cm(slug, name, description, category, country_code, uni_name, is_private)
left join public.countries c on c.code = cm.country_code
left join public.universities u on u.name = cm.uni_name
on conflict (slug) do nothing;

insert into public.events (
  slug, title, description, category, country_id, university_id, location, starts_at, ends_at, capacity, is_demo_content
)
select
  ev.slug, ev.title, ev.description, ev.category, c.id, u.id, ev.location, ev.starts_at::timestamptz, ev.ends_at::timestamptz, ev.capacity, true
from (
  values
    ('lpu-intl-welcome-meetup', 'International Student Welcome Meetup (Sample Event)', 'Meet fellow first-year international students, get campus map walkthroughs, and connect with senior buddies.', 'Welcome Meetup', 'IN', 'Lovely Professional University', 'Student Activity Centre, LPU Campus', '2026-12-12T10:30:00Z', '2026-12-12T12:30:00Z', 120),
    ('cultural-exchange-day', 'Cultural Exchange Day (Sample Event)', 'Share traditional music, stories, and regional snacks with peers from 15+ countries.', 'Cultural Exchange', 'IN', 'Lovely Professional University', 'International Lounge, Block 32', '2026-12-16T16:00:00Z', '2026-12-16T18:30:00Z', 150),
    ('campus-orientation-walk', 'Campus Orientation & Essentials Tour (Sample Event)', 'Guided walk covering the library, health center, campus bank branch, and dining halls.', 'Orientation', 'IN', 'Lovely Professional University', 'Main Gate Welcome Desk', '2026-12-18T09:30:00Z', '2026-12-18T11:30:00Z', 60),
    ('language-exchange-cafe', 'Hindi & Global Language Exchange (Sample Event)', 'Practice everyday Hindi, French, and German greetings over tea in small peer tables.', 'Language Exchange', null, null, 'Campus Library Café', '2026-12-20T15:00:00Z', '2026-12-20T16:30:00Z', 45),
    ('student-networking-evening', 'International Tech & Career Networking (Sample Event)', 'Connect with seniors in CSE, business, and research clubs for semester project tips.', 'Networking', null, null, 'Innovation Studio Hall', '2026-12-22T17:00:00Z', '2026-12-22T19:00:00Z', 80),
    ('weekend-city-exploration', 'Weekend City Exploration: Amritsar Heritage Trip (Sample Event)', 'Group student excursion organized with campus transport and local student guides.', 'City Exploration', 'IN', 'Lovely Professional University', 'Phagwara Bus Terminal Pickup', '2026-12-27T07:30:00Z', '2026-12-27T19:00:00Z', 40)
) as ev(slug, title, description, category, country_code, uni_name, location, starts_at, ends_at, capacity)
left join public.countries c on c.code = ev.country_code
left join public.universities u on u.name = ev.uni_name
on conflict (slug) do nothing;

insert into public.language_phrases (
  slug, source_language, target_language, category, original_text, translated_text, pronunciation, is_demo_content
)
values
  ('hi-greet-namaste', 'English', 'Hindi', 'Greetings', 'Hello, nice to meet you.', 'नमस्ते, आपसे मिलकर अच्छा लगा।', 'Namaste, aapse milkar achha laga.', true),
  ('hi-intro-name', 'English', 'Hindi', 'Introducing yourself', 'My name is Chinedu and I am from Nigeria.', 'मेरा नाम चिनेदु है और मैं नाइजीरिया से हूँ।', 'Mera naam Chinedu hai aur main Nigeria se hoon.', true),
  ('hi-uni-library', 'English', 'Hindi', 'University and classroom', 'Where is the university library?', 'विश्वविद्यालय का पुस्तकालय कहाँ है?', 'Vishwavidyalaya ka pustakalaya kahan hai?', true),
  ('hi-accom-room', 'English', 'Hindi', 'Accommodation', 'There is an issue with the water in my room.', 'मेरे कमरे में पानी की समस्या है।', 'Mere kamre mein paani ki samasya hai.', true),
  ('hi-food-less-spicy', 'English', 'Hindi', 'Food and restaurants', 'Please make it less spicy.', 'कृपया इसे कम तीखा बनाएं।', 'Kripaya ise kam teekha banayein.', true),
  ('hi-shop-price', 'English', 'Hindi', 'Shopping', 'How much does this cost?', 'यह कितने का है?', 'Yah kitne ka hai?', true),
  ('hi-trans-campus', 'English', 'Hindi', 'Transportation', 'Please stop at the main university gate.', 'कृपया विश्वविद्यालय के मुख्य गेट पर रोकें।', 'Kripaya vishwavidyalaya ke mukhya gate par rokein.', true),
  ('hi-health-pharmacy', 'English', 'Hindi', 'Healthcare', 'Where is the nearest pharmacy or clinic?', 'सबसे नज़दीकी दवा की दुकान या क्लिनिक कहाँ है?', 'Sabse nazdeeki dawa ki dukaan ya clinic kahan hai?', true),
  ('hi-bank-account', 'English', 'Hindi', 'Banking', 'I want to open a student bank account.', 'मैं एक छात्र बैंक खाता खोलना चाहता हूँ।', 'Main ek chhatra bank khata kholna chahta hoon.', true),
  ('hi-emerg-help', 'English', 'Hindi', 'Emergency communication', 'Please help me, I need urgent assistance.', 'कृपया मेरी मदद करें, मुझे तुरंत सहायता चाहिए।', 'Kripaya meri madad karein, mujhe turant sahayata chahiye.', true),
  ('hi-friend-tea', 'English', 'Hindi', 'Making friends', 'Would you like to have tea together after class?', 'क्या आप कक्षा के बाद साथ में चाय पीना चाहेंगे?', 'Kya aap kaksha ke baad saath mein chai peena chahenge?', true),
  ('fr-greet-hello', 'English', 'French', 'Greetings', 'Hello, nice to meet you.', 'Bonjour, ravi de vous rencontrer.', null, true),
  ('fr-uni-library', 'English', 'French', 'University and classroom', 'Where is the university library?', 'Où se trouve la bibliothèque universitaire ?', null, true),
  ('de-greet-hello', 'English', 'German', 'Greetings', 'Hello, nice to meet you.', 'Hallo, schön Sie kennenzulernen.', null, true),
  ('de-uni-library', 'English', 'German', 'University and classroom', 'Where is the university library?', 'Wo ist die Universitätsbibliothek?', null, true),
  ('en-greet-welcome', 'English', 'English', 'Greetings', 'Hi! Is this seat free?', 'Hi! Is this seat free?', null, true)
on conflict (slug) do nothing;

insert into public.support_faqs (
  slug, category, question, answer, verification_note
)
values
  (
    'faq-admission-bonafide',
    'University admission',
    'How do I request a bonafide student letter for banking or SIM cards?',
    'Log in to your university student portal or visit the International Student Office with your student ID and passport. Most campuses issue digital or stamped bonafide letters within 1–3 working days.',
    'Confirm exact portal steps and processing timelines with your host university International Office.'
  ),
  (
    'faq-immigration-frro',
    'Immigration and documentation',
    'When should international students complete e-FRRO registration in India?',
    'Students holding long-term student visas (over 180 days) are generally required to submit e-FRRO registration within 14 days of arrival, using their passport, visa, arrival stamp, and university Form C.',
    'Immigration rules are subject to change. Always verify requirements on indianfrro.gov.in and with your university International Office.'
  ),
  (
    'faq-healthcare-clinic',
    'Healthcare',
    'What should I do if I feel unwell after hours on campus?',
    'Visit your university 24/7 campus health clinic or contact hostel security for immediate transport to the campus medical center. Keep your student ID and insurance policy details handy.',
    'Medical guidance here is informational only; seek licensed medical care or call local emergency dispatch in urgent situations.'
  )
on conflict (slug) do nothing;

