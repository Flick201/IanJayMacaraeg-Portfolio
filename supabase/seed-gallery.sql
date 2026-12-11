-- Starting gallery = exactly what the site shows today. Only runs while the table is empty.
insert into public.gallery_items (category, title, alt, image_url, image_md_url, image_sm_url, width, height, wide, published, sort)
select * from (values
  ('art', 'Character 01', '2D character design art 01', 'assets/img/character1-lg.webp', 'assets/img/character1-md.webp', 'assets/img/character1-sm.webp', 657, 900, false, true, 0),
  ('art', 'Character 02', '2D character design art 02', 'assets/img/character2-lg.webp', 'assets/img/character2-md.webp', 'assets/img/character2-sm.webp', 657, 900, false, true, 1),
  ('art', 'Character 03', '2D character design art 03', 'assets/img/character3-lg.webp', 'assets/img/character3-md.webp', 'assets/img/character3-sm.webp', 656, 900, false, true, 2),
  ('art', 'Character 04', '2D character design art 04', 'assets/img/character4-lg.webp', 'assets/img/character4-md.webp', 'assets/img/character4-sm.webp', 657, 900, false, true, 3),
  ('photo', 'Photo 01', 'Photography and Lightroom edit 01', 'assets/img/lightroom-edit-1-lg.webp', 'assets/img/lightroom-edit-1-md.webp', 'assets/img/lightroom-edit-1-sm.webp', 900, 675, true, true, 0),
  ('photo', 'Photo 02', 'Photography and Lightroom edit 02', 'assets/img/lightroom-edit-2-lg.webp', 'assets/img/lightroom-edit-2-md.webp', 'assets/img/lightroom-edit-2-sm.webp', 900, 675, true, true, 1),
  ('cert', 'Certificate 01', 'Certificate design 01', 'assets/img/certificate-design-draft-edit-lg.webp', 'assets/img/certificate-design-draft-edit-md.webp', 'assets/img/certificate-design-draft-edit-sm.webp', 900, 506, true, true, 0),
  ('cert', 'Certificate 02', 'Certificate design 02', 'assets/img/certificate-design-draft-edit-2-lg.webp', 'assets/img/certificate-design-draft-edit-2-md.webp', 'assets/img/certificate-design-draft-edit-2-sm.webp', 900, 506, true, true, 1),
  ('logo', 'Logo 01', 'Logo design 01', 'assets/img/group4-mt101-bsit2-1-lg.webp', 'assets/img/group4-mt101-bsit2-1-md.webp', 'assets/img/group4-mt101-bsit2-1-sm.webp', 900, 525, false, true, 0),
  ('logo', 'Logo 02', 'Logo design 02', 'assets/img/logo-title-lg.webp', 'assets/img/logo-title-md.webp', 'assets/img/logo-title-sm.webp', 900, 506, false, true, 1),
  ('logo', 'Logo 03', 'Logo design 03', 'assets/img/logo-lg.webp', 'assets/img/logo-md.webp', 'assets/img/logo-sm.webp', 900, 900, false, true, 2),
  ('logo', 'Logo 04', 'Logo design 04', 'assets/img/4-lg.webp', 'assets/img/4-md.webp', 'assets/img/4-sm.webp', 500, 500, false, true, 3),
  ('logo', 'Logo 05', 'Logo design 05', 'assets/img/5-lg.webp', 'assets/img/5-md.webp', 'assets/img/5-sm.webp', 500, 500, false, true, 4),
  ('logo', 'Logo 06', 'Logo design 06', 'assets/img/6-lg.webp', 'assets/img/6-md.webp', 'assets/img/6-sm.webp', 500, 500, false, true, 5),
  ('graphic', 'Graphic 01', 'Graphic design 01', 'assets/img/portrait1-lg.webp', 'assets/img/portrait1-md.webp', 'assets/img/portrait1-sm.webp', 643, 900, false, true, 0),
  ('graphic', 'Graphic 02', 'Graphic design 02', 'assets/img/portrait2-lg.webp', 'assets/img/portrait2-md.webp', 'assets/img/portrait2-sm.webp', 643, 900, false, true, 1),
  ('graphic', 'Graphic 03', 'Graphic design 03', 'assets/img/portrait3-lg.webp', 'assets/img/portrait3-md.webp', 'assets/img/portrait3-sm.webp', 591, 900, false, true, 2),
  ('graphic', 'Graphic 04', 'Graphic design 04', 'assets/img/portrait4-lg.webp', 'assets/img/portrait4-md.webp', 'assets/img/portrait4-sm.webp', 600, 900, false, true, 3),
  ('graphic', 'Graphic 05', 'Graphic design 05', 'assets/img/9-lg.webp', 'assets/img/9-md.webp', 'assets/img/9-sm.webp', 720, 900, false, true, 4),
  ('graphic', 'Graphic 06', 'Graphic design 06', 'assets/img/digitalart-macaraegianjayp-lg.webp', 'assets/img/digitalart-macaraegianjayp-md.webp', 'assets/img/digitalart-macaraegianjayp-sm.webp', 900, 643, true, true, 5),
  ('graphic', 'Graphic 07', 'Graphic design 07', 'assets/img/eat-o-clock-banner-lg.webp', 'assets/img/eat-o-clock-banner-md.webp', 'assets/img/eat-o-clock-banner-sm.webp', 900, 450, true, true, 6),
  ('graphic', 'Graphic 08', 'Graphic design 08', 'assets/img/eat-o-clock-brochure-front-lg.webp', 'assets/img/eat-o-clock-brochure-front-md.webp', 'assets/img/eat-o-clock-brochure-front-sm.webp', 900, 695, true, true, 7),
  ('graphic', 'Graphic 09', 'Graphic design 09', 'assets/img/eat-o-clock-brochure-back-lg.webp', 'assets/img/eat-o-clock-brochure-back-md.webp', 'assets/img/eat-o-clock-brochure-back-sm.webp', 900, 695, true, true, 8),
  ('graphic', 'Graphic 10', 'Graphic design 10', 'assets/img/1-lg.webp', 'assets/img/1-md.webp', 'assets/img/1-sm.webp', 900, 900, false, true, 9),
  ('graphic', 'Graphic 11', 'Graphic design 11', 'assets/img/2-lg.webp', 'assets/img/2-md.webp', 'assets/img/2-sm.webp', 900, 900, false, true, 10),
  ('graphic', 'Graphic 12', 'Graphic design 12', 'assets/img/7-lg.webp', 'assets/img/7-md.webp', 'assets/img/7-sm.webp', 900, 900, false, true, 11),
  ('graphic', 'Graphic 13', 'Graphic design 13', 'assets/img/8-lg.webp', 'assets/img/8-md.webp', 'assets/img/8-sm.webp', 900, 900, false, true, 12),
  ('graphic', 'Graphic 14', 'Graphic design 14', 'assets/img/landscape-poster-centered-revised-2-lg.webp', 'assets/img/landscape-poster-centered-revised-2-md.webp', 'assets/img/landscape-poster-centered-revised-2-sm.webp', 900, 506, true, true, 13),
  ('graphic', 'Graphic 15', 'Graphic design 15', 'assets/img/loading-screen-lg.webp', 'assets/img/loading-screen-md.webp', 'assets/img/loading-screen-sm.webp', 900, 506, true, true, 14),
  ('graphic', 'Graphic 16', 'Graphic design 16', 'assets/img/macaraeg-ian-jay-p-bsit-1-1-lg.webp', 'assets/img/macaraeg-ian-jay-p-bsit-1-1-md.webp', 'assets/img/macaraeg-ian-jay-p-bsit-1-1-sm.webp', 900, 505, true, true, 15),
  ('graphic', 'Graphic 17', 'Graphic design 17', 'assets/img/tarpaulin-design-draft-edit-lg.webp', 'assets/img/tarpaulin-design-draft-edit-md.webp', 'assets/img/tarpaulin-design-draft-edit-sm.webp', 900, 506, true, true, 16),
  ('graphic', 'Graphic 18', 'Graphic design 18', 'assets/img/vexel-art-pc-lg.webp', 'assets/img/vexel-art-pc-md.webp', 'assets/img/vexel-art-pc-sm.webp', 720, 514, true, true, 17),
  ('graphic', 'Graphic 19', 'Graphic design 19', 'assets/img/3-lg.webp', 'assets/img/3-md.webp', 'assets/img/3-sm.webp', 900, 900, false, true, 18)
) as v(category, title, alt, image_url, image_md_url, image_sm_url, width, height, wide, published, sort)
where not exists (select 1 from public.gallery_items);

select category, count(*) from public.gallery_items group by category order by category;
