-- Real names for the 33 starting gallery pictures.
-- Safe to run more than once: only pictures that still have their old number name are changed.
with names (category, old_title, new_title, new_alt) as (values
  ('photo', 'Photo 01', 'Saint Vincent Ferrer Prayer Park', 'Saint Vincent Ferrer Prayer Park chapel under a deep blue sky'),
  ('photo', 'Photo 02', 'Sunset under a flowering tree', 'Orange sunset behind a flowering tree beside a road'),
  ('art', 'Character 01', 'Arms crossed, IT Adventure character', 'Game character with long black hair and glasses, arms crossed'),
  ('art', 'Character 02', 'Fist bump, IT Adventure character', 'Laughing game character holding out a fist'),
  ('art', 'Character 03', 'Starry eyes, IT Adventure character', 'Waving game character with brown hair and stars in her eyes'),
  ('art', 'Character 04', 'Ian, IT Adventure character', 'Game character of Ian with glasses, smiling and making a peace sign'),
  ('logo', 'Logo 01', 'BSIT logo', 'Bachelor of Science in Information Technology logo with a circuit globe, laurel and open book'),
  ('logo', 'Logo 02', 'IT Adventure game logo', 'IT Adventure: The Code Conquest logo with four characters over grass lettering'),
  ('logo', 'Logo 03', 'Eat O’Clock logo', 'Eat O’Clock restaurant logo with a spoon, a fork and a clock'),
  ('logo', 'Logo 04', 'Airbnb logo concept: map pin', 'Airbnb logo concept with a letter A and a map pin holding a heart'),
  ('logo', 'Logo 05', 'Airbnb logo concept: house', 'Airbnb logo concept with a coral house and a heart inside'),
  ('logo', 'Logo 06', 'Airbnb logo concept: wordmark', 'Airbnb logo concept with the name split between coral and white'),
  ('graphic', 'Graphic 01', 'Girl with headphones', 'Faceless illustration of a girl with blue headphones around her neck'),
  ('graphic', 'Graphic 02', 'Girl with black ribbons', 'Faceless illustration of a girl with red hair and black ribbons'),
  ('graphic', 'Graphic 03', 'Portrait in a navy top', 'Digital portrait of a woman with tied hair in a navy top'),
  ('graphic', 'Graphic 04', 'Smiling portrait', 'Digital portrait of a smiling woman with long brown hair'),
  ('graphic', 'Graphic 05', 'Why choose us, AscendyX post', 'AscendyX post titled Why choose us, with a grid of office photos'),
  ('graphic', 'Graphic 06', 'Protest rally digital art', 'Digital artwork of a crowded protest rally with banners'),
  ('graphic', 'Graphic 07', 'Eat O’Clock banner', 'Eat O’Clock restaurant banner with a spread of Filipino dishes'),
  ('graphic', 'Graphic 08', 'Eat O’Clock brochure cover', 'Outside of the Eat O’Clock brochure with a welcome note and contact details'),
  ('graphic', 'Graphic 09', 'Eat O’Clock brochure menu', 'Inside of the Eat O’Clock brochure with the breakfast, main dish, dessert and drinks menu'),
  ('graphic', 'Graphic 10', 'Scaling your business smarter, AscendyX post', 'AscendyX post titled Scaling your business smarter, with a handshake'),
  ('graphic', 'Graphic 11', 'Growth made simple, AscendyX post', 'AscendyX post titled Growth made simple, with a tall building and an arrow'),
  ('graphic', 'Graphic 12', 'What we offer, AscendyX post', 'AscendyX post listing its digital marketing services'),
  ('graphic', 'Graphic 13', 'Smart strategies, AscendyX post', 'AscendyX post with the line Smart strategies, boundless growth'),
  ('graphic', 'Graphic 14', 'IT Adventure poster', 'IT Adventure: The Code Conquest poster with the game logo above a school building'),
  ('graphic', 'Graphic 15', 'IT Adventure loading screen', 'IT Adventure loading screen with the four game characters'),
  ('graphic', 'Graphic 16', 'Protecting nature poster', 'Poster about protecting nature with a forest, wild animals, the ocean and Earth'),
  ('graphic', 'Graphic 17', 'Regional autonomy workshop banner', 'Event banner for the Stakeholders’ Consultation-Workshop on Regional Autonomy in Baguio City'),
  ('graphic', 'Graphic 18', 'Desktop computer vexel art', 'Vexel art of a desktop computer on a wooden table'),
  ('graphic', 'Graphic 19', 'Ascend with us, AscendyX post', 'AscendyX post titled Ascend with us, with a rising bar chart'),
  ('cert', 'Certificate 01', 'Certificate of Appreciation', 'Certificate of Appreciation design with a woven fabric border on the left'),
  ('cert', 'Certificate 02', 'Certificate of Participation', 'Certificate of Participation design with a woven fabric border along the bottom')
), changed as (
  update public.gallery_items g
  set title = n.new_title, alt = n.new_alt
  from names n
  where g.category = n.category and g.title = n.old_title
  returning g.id
)
select count(*) as pictures_renamed from changed;
