-- ============================================================
-- FAR FROM HOME - Phase 2 Seed Data (Student Essentials)
-- ============================================================
-- Demo content for India, Nigeria, United Kingdom, Canada, and Germany
-- across English, Hindi, French, and German.
-- Marked is_demo_content = true with explicit verification notes.

-- Guides (Welcome Hub & Essential Services)
insert into public.guides (
  slug, module, country_id, category, language, title, description, steps, useful_links, is_demo_content, verification_note
)
select
  g.slug, g.module, c.id, g.category, g.language, g.title, g.description, g.steps::jsonb, g.useful_links::jsonb, true,
  'Illustrative demo guide — verify current fees, rules, and official procedures with your university international office or local authorities.'
from (
  values
    (
      'welcome-lpu-university-life',
      'welcome_hub',
      'IN',
      'university_life',
      'English',
      'University Life & Semester Rhythm in India (LPU Starter)',
      'What to expect in your first month on an Indian university campus — attendance policies, UMS portals, hostel curfews, and student clubs.',
      '["Log into your university management portal (such as LPU UMS) during orientation week to confirm timetable, room blocks, and mentor details.","Track minimum attendance requirements early — most Indian engineering and degree programs enforce strict 75% attendance rules.","Visit the Division of International Affairs / International Student Office for orientation packets, ID validation, and buddy introductions.","Join student cultural societies and tech clubs during the first two weeks to build friends outside your hostel block."]',
      '[{"label":"Lovely Professional University (Official)","url":"https://www.lpu.in"},{"label":"Study in India Portal","url":"https://www.studyinindia.gov.in"}]'
    ),
    (
      'welcome-india-hindi-campus-prep',
      'welcome_hub',
      'IN',
      'university_life',
      'Hindi',
      'कैंपस जीवन और ओरिएंटेशन गाइड (भारत)',
      'विश्वविद्यालय के पहले सप्ताह में आईडी कार्ड, हॉस्टल नियम, और अंतरराष्ट्रीय छात्र सहायता केंद्र से जुड़ने की सरल जानकारी।',
      '["ओरिएंटेशन सप्ताह में इंटरनेशनल स्टूडेंट ऑफिस से अपना छात्र पहचान पत्र (Student ID) और कैंपस मैप प्राप्त करें।","कक्षाओं की नियमित उपस्थिति (Attendance) और समय-सारणी को विश्वविद्यालय पोर्टल पर रोज़ जांचें।","हॉस्टल वार्डन और मेंटर के संपर्क नंबर अपने फोन में सेव रखें।"]',
      '[{"label":"Study in India Portal","url":"https://www.studyinindia.gov.in"}]'
    ),
    (
      'india-student-banking-upi',
      'essential_services',
      'IN',
      'banking',
      'English',
      'Opening a Student Bank Account & UPI in India',
      'How international students open a Non-Resident Ordinary (NRO) or student bank account and enable UPI QR payments on campus.',
      '["Collect a bonafide student certificate and hostel address proof letter from your university International Office.","Bring your passport, valid Indian student visa, FRRO registration copy (once issued), and 2–4 passport-size photographs to a campus bank branch.","Ask specifically for an international student NRO account and debit card compatible with UPI.","Once your Indian mobile number is linked to your bank account, activate a UPI app for instant campus payments."]',
      '[{"label":"Reserve Bank of India","url":"https://www.rbi.org.in"},{"label":"NPCI BHIM UPI Info","url":"https://www.bhimupi.org.in"}]'
    ),
    (
      'india-sim-card-guide',
      'essential_services',
      'IN',
      'sim_cards',
      'English',
      'Getting an Indian SIM Card (Airtel / Jio / Vi)',
      'Passport-verified SIM activation steps for international students arriving at airport kiosks or campus telecom counters.',
      '["Carry your original passport, valid Indian visa page, university admission/bonafide letter, and a local campus contact number.","Visit an official carrier store (Airtel, Jio, or Vi) or airport arrival counter.","Complete biometric/photo KYC and local reference verification.","Choose a monthly 1.5 GB/day or 2 GB/day data plan before linking banking apps."]',
      '[{"label":"Department of Telecommunications India","url":"https://dot.gov.in"}]'
    ),
    (
      'india-frro-documentation',
      'essential_services',
      'IN',
      'documentation',
      'English',
      'FRRO Registration & Visa Compliance (India)',
      'Mandatory Foreigners Regional Registration Office (e-FRRO) registration steps within 14 days of arriving on a Student Visa.',
      '["Check your visa endorsement — most long-term student visas require e-FRRO registration within 14 days of arrival.","Request the Form C / hostel residence certificate and bonafide letter from your university International Office.","Scan your passport bio page, visa stamp, arrival stamp, and photo, then submit online on the official e-FRRO portal.","Download and save your Registration Certificate (RC/RP) PDF."]',
      '[{"label":"Indian e-FRRO Official Portal","url":"https://indianfrro.gov.in"}]'
    ),
    (
      'india-emergency-contacts',
      'essential_services',
      'IN',
      'emergency_contacts',
      'English',
      'Emergency Contacts & Safety Directory (India)',
      'Key national emergency numbers in India plus steps to save campus security and embassy contacts.',
      '["National All-in-One Emergency Helpline (India): 112.","Medical Ambulance: 108 / 102 · Fire: 101 · Police: 100 · Women Helpline: 1091.","Save your university 24/7 security control room and International Office emergency phone immediately on arrival.","Register your arrival details with your home country High Commission / Embassy in New Delhi."]',
      '[{"label":"India Emergency 112 Portal","url":"https://112.gov.in"}]'
    ),
    (
      'uk-student-banking-sim',
      'essential_services',
      'GB',
      'banking',
      'English',
      'UK Student Bank Accounts & Digital Cards',
      'Opening a high-street or digital UK bank account using your university bank letter.',
      '["Download a stamped Bank Introduction Letter from your university student portal.","Apply with digital or high-street banks using your passport and eVisa share code.","Set up contactless payments for UK buses, trains, and campus cafes."]',
      '[{"label":"UKCISA Banking Advice","url":"https://www.ukcisa.org.uk"}]'
    ),
    (
      'canada-sin-documentation-french',
      'essential_services',
      'CA',
      'documentation',
      'French',
      'Numéro d’assurance sociale (NAS) & Permis d’études',
      'Démarches pour obtenir votre NAS auprès de Service Canada afin de travailler légalement sur ou hors campus.',
      '["Vérifiez que votre permis d’études mentionne l’autorisation de travailler au Canada.","Prenez rendez-vous dans un centre Service Canada avec votre passeport et votre permis d’études original.","Conservez votre numéro NAS confidentiel."]',
      '[{"label":"Service Canada","url":"https://www.canada.ca"}]'
    ),
    (
      'germany-blocked-account-iban',
      'essential_services',
      'DE',
      'banking',
      'German',
      'Sperrkonto freischalten & deutsches Girokonto',
      'So verknüpfen Sie Ihr Sperrkonto mit einem deutschen Girokonto nach der Anmeldung.',
      '["Schließen Sie zuerst die Wohnungsanmeldung (Anmeldung) beim Bürgeramt ab.","Eröffnen Sie ein deutsches Girokonto mit Reisepass, Visum und Meldebestätigung.","Hinterlegen Sie Ihre neue deutsche IBAN beim Sperrkonto-Anbieter."]',
      '[{"label":"DAAD Financial Info","url":"https://www.study-in-germany.de"}]'
    )
) as g(slug, module, country_code, category, language, title, description, steps, useful_links)
left join public.countries c on c.code = g.country_code
on conflict (slug) do nothing;

-- Food Items
insert into public.food_items (
  slug, country_id, name, category, language, description, dietary_tags, spice_level, image_url, tips, is_demo_content
)
select
  f.slug, c.id, f.name, f.category, f.language, f.description, f.dietary_tags::text[], f.spice_level, f.image_url, f.tips, true
from (
  values
    (
      'north-indian-veg-thali',
      'IN',
      'North Indian Vegetarian Thali',
      'campus_meals',
      'English',
      'Balanced platter with dal (lentils), paneer curry, seasonal sabzi, chapati flatbread, jeera rice, and cooling yogurt raita.',
      '{Vegetarian,"No Beef","No Pork"}',
      'medium',
      '/images/food/indian-thali.jpg',
      'Available at nearly every campus mess and dhaba around Phagwara & Punjab. Ask for less spicy (kam mirch) in week one.'
    ),
    (
      'spiced-chicken-biryani',
      'IN',
      'Aromatic Chicken Biryani (Halal Options)',
      'staples',
      'English',
      'Fragrant basmati rice slow-cooked with saffron, warm spices, tender chicken, and served with cooling raita.',
      '{Halal,"No Beef","No Pork",Gluten-Free}',
      'medium',
      '/images/food/chicken-biryani.jpg',
      'Look for verified Halal-certified kitchens near campus before ordering.'
    ),
    (
      'masala-chai-campus',
      'IN',
      'Freshly Brewed Masala Chai',
      'beverages',
      'Hindi',
      'Black tea simmered with milk, crushed cardamom, ginger, and warming spices — the heart of Indian campus breaks.',
      '{Vegetarian,Gluten-Free,"No Beef","No Pork"}',
      'mild',
      '/images/food/masala-chai.jpg',
      'Ask for adrak wali chai (ginger tea) during winter mornings or kam cheeni for less sugar.'
    ),
    (
      'nigerian-jollof-plantain',
      'NG',
      'Smoky Nigerian Jollof Rice & Fried Plantain',
      'staples',
      'English',
      'Long-grain rice cooked in rich tomato-pepper-onion stew with sweet fried plantains (dodo) and grilled protein.',
      '{Halal,Gluten-Free,"No Pork"}',
      'spicy',
      '/images/food/nigerian-jollof.jpg',
      'Students moving from Nigeria often cook Jollof together on weekends using Indian basmati rice and fresh Roma tomatoes.'
    ),
    (
      'uk-campus-fish-and-chips',
      'GB',
      'British Fish & Chips with Mushy Peas',
      'street_food',
      'English',
      'Crisp battered white fish served with thick-cut chips, lemon, and peas — a staple Friday meal across UK university towns.',
      '{Halal,"No Beef","No Pork"}',
      'mild',
      '/images/food/fish-and-chips.jpg',
      'Check local chippies for vegetable-oil frying if keeping Halal or pescatarian.'
    ),
    (
      'canadian-poutine-comfort',
      'CA',
      'Classic Canadian Poutine (Veg Gravy Options)',
      'street_food',
      'French',
      'Crispy fries topped with squeaky cheddar curds and warm savory gravy — many campus cafes offer mushroom vegetarian gravy.',
      '{Vegetarian,"No Beef","No Pork"}',
      'mild',
      '/images/food/canadian-poutine.jpg',
      'Always ask whether the gravy is mushroom-based or meat stock if keeping Vegetarian or Halal.'
    ),
    (
      'german-laugenbrezel-bakery',
      'DE',
      'Bavarian Laugenbrezel & Bakery Rolls',
      'breakfast',
      'German',
      'Warm soft lye-baked pretzel sprinkled with coarse salt — an affordable grab-and-go breakfast before morning lectures.',
      '{Vegan,Vegetarian,Halal,"No Beef","No Pork"}',
      'mild',
      '/images/food/german-pretzel.jpg',
      'Plain Laugenbrezeln are typically vegan, whereas Butterbrezeln contain dairy butter.'
    )
) as f(slug, country_code, name, category, language, description, dietary_tags, spice_level, image_url, tips)
join public.countries c on c.code = f.country_code
on conflict (slug) do nothing;

-- Cultural Guides
insert into public.cultural_guides (
  slug, country_id, category, language, title, summary, dos, donts, is_demo_content
)
select
  cg.slug, c.id, cg.category, cg.language, cg.title, cg.summary, cg.dos::text[], cg.donts::text[], true
from (
  values
    (
      'india-dining-hospitality-customs',
      'IN',
      'dining_customs',
      'English',
      'Indian Dining Customs & Campus Hospitality',
      'Warm hospitality is central to Indian culture. Sharing meals is a common way classmates welcome international students.',
      '{"Use your right hand when eating traditional flatbreads or receiving food.","Check green (vegetarian) and red (non-veg) dots on packaged foods in India."}',
      '{"Do not feel pressured to eat overly spicy dishes — asking for mild spice is normal.","Avoid wearing shoes inside prayer spaces or traditional homes."}'
    ),
    (
      'nigeria-greetings-hospitality',
      'NG',
      'traditions',
      'English',
      'Nigerian Warmth, Respect & Community Culture',
      'Nigerian campus culture values warm greetings, elder respect, expressive music, and collaborative study circles.',
      '{"Greet elders, lecturers, and peers warmly before jumping into requests."}',
      '{"Avoid handing items to elders or lecturers with your left hand."}'
    ),
    (
      'uk-queuing-academic-etiquette',
      'GB',
      'etiquette',
      'English',
      'British Queueing, Politeness & Seminar Culture',
      'Everyday life in the UK relies on orderly queues, understated politeness, and independent critical discussion.',
      '{"Always wait in line calmly for buses, campus coffee counters, and desks."}',
      '{"Avoid skipping ahead in queues or speaking loudly in quiet train carriages."}'
    ),
    (
      'canada-multicultural-norms-french',
      'CA',
      'traditions',
      'French',
      'Vie multiculturelle et courtoisie au Canada',
      'Les campus canadiens valorisent la ponctualité, l’inclusivité et le bénévolat étudiant.',
      '{"Tenez la porte à la personne derrière vous et remerciez le chauffeur de bus."}',
      '{"Ne négligez pas les rendez-vous médicaux sans prévenir à l’avance."}'
    ),
    (
      'germany-punctuality-recycling',
      'DE',
      'etiquette',
      'German',
      'Pünktlichkeit, Pfand & Ruhezeiten in Deutschland',
      'Klare Regeln für Pünktlichkeit, Mülltrennung (Pfand) und Sonntagsruhe machen den Alltag in Deutschland entspannt.',
      '{"Erscheinen Sie pünktlich zu Vorlesungen und Terminen.","Geben Sie Pfandflaschen im Supermarkt am Automaten zurück."}',
      '{"Spielen Sie sonntags oder nach 22:00 Uhr keine laute Musik im Wohnheim."}'
    )
) as cg(slug, country_code, category, language, title, summary, dos, donts)
join public.countries c on c.code = cg.country_code
on conflict (slug) do nothing;

