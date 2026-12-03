-- ============================================================
-- FAR FROM HOME - Seed Data (Countries & Universities)
-- ============================================================
-- Includes Nigeria -> India (Lovely Professional University)
-- plus global countries and partner universities.

insert into public.countries (name, code, region, primary_language, currency_code, is_destination_supported)
values
  ('India', 'IN', 'South Asia', 'Hindi / English', 'INR', true),
  ('Nigeria', 'NG', 'West Africa', 'English', 'NGN', true),
  ('United Kingdom', 'GB', 'Europe', 'English', 'GBP', true),
  ('Canada', 'CA', 'North America', 'English / French', 'CAD', true),
  ('Germany', 'DE', 'Europe', 'German', 'EUR', true),
  ('United States', 'US', 'North America', 'English', 'USD', true),
  ('Australia', 'AU', 'Oceania', 'English', 'AUD', true),
  ('Ghana', 'GH', 'West Africa', 'English', 'GHS', true),
  ('Kenya', 'KE', 'East Africa', 'English / Swahili', 'KES', true),
  ('Nepal', 'NP', 'South Asia', 'Nepali', 'NPR', true),
  ('Bangladesh', 'BD', 'South Asia', 'Bengali', 'BDT', true),
  ('France', 'FR', 'Europe', 'French', 'EUR', true)
on conflict (code) do nothing;

-- Seed Universities mapped by country code
insert into public.universities (country_id, name, city, state_or_province, website_url, international_office_email)
select c.id, u.name, u.city, u.state_or_province, u.website_url, u.international_office_email
from (
  values
    ('IN', 'Lovely Professional University', 'Phagwara', 'Punjab', 'https://www.lpu.in', 'international@lpu.co.in'),
    ('IN', 'University of Delhi', 'New Delhi', 'Delhi', 'https://www.du.ac.in', 'fsr@du.ac.in'),
    ('IN', 'Indian Institute of Technology Delhi', 'New Delhi', 'Delhi', 'https://home.iitd.ac.in', 'intl@iitd.ac.in'),
    ('IN', 'Manipal Academy of Higher Education', 'Manipal', 'Karnataka', 'https://manipal.edu', 'intl.admissions@manipal.edu'),
    ('IN', 'Vellore Institute of Technology', 'Vellore', 'Tamil Nadu', 'https://vit.ac.in', 'ir@vit.ac.in'),
    ('GB', 'University of Manchester', 'Manchester', 'England', 'https://www.manchester.ac.uk', 'international@manchester.ac.uk'),
    ('GB', 'University of Edinburgh', 'Edinburgh', 'Scotland', 'https://www.ed.ac.uk', 'international@ed.ac.uk'),
    ('GB', 'Imperial College London', 'London', 'England', 'https://www.imperial.ac.uk', 'international@imperial.ac.uk'),
    ('CA', 'University of Toronto', 'Toronto', 'Ontario', 'https://www.utoronto.ca', 'cie.information@utoronto.ca'),
    ('CA', 'University of British Columbia', 'Vancouver', 'British Columbia', 'https://www.ubc.ca', 'international.house@ubc.ca'),
    ('CA', 'McGill University', 'Montreal', 'Quebec', 'https://www.mcgill.ca', 'international.students@mcgill.ca'),
    ('DE', 'Technical University of Munich', 'Munich', 'Bavaria', 'https://www.tum.de', 'international@tum.de'),
    ('DE', 'RWTH Aachen University', 'Aachen', 'North Rhine-Westphalia', 'https://www.rwth-aachen.de', 'international@rwth-aachen.de'),
    ('DE', 'Heidelberg University', 'Heidelberg', 'Baden-Württemberg', 'https://www.uni-heidelberg.de', 'dezernat.internationale@zuv.uni-heidelberg.de'),
    ('US', 'Arizona State University', 'Tempe', 'Arizona', 'https://www.asu.edu', 'issc@asu.edu'),
    ('US', 'Northeastern University', 'Boston', 'Massachusetts', 'https://www.northeastern.edu', 'ogs@northeastern.edu'),
    ('AU', 'University of Melbourne', 'Melbourne', 'Victoria', 'https://www.unimelb.edu.au', 'international-support@unimelb.edu.au'),
    ('NG', 'University of Lagos', 'Lagos', 'Lagos', 'https://unilag.edu.ng', 'international@unilag.edu.ng'),
    ('FR', 'Sorbonne University', 'Paris', 'Île-de-France', 'https://www.sorbonne-universite.fr', 'international@sorbonne-universite.fr')
) as u(country_code, name, city, state_or_province, website_url, international_office_email)
join public.countries c on c.code = u.country_code
on conflict (country_id, name) do nothing;

