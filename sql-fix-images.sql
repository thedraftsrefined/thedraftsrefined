-- Cover images for all main posts
-- Run in Supabase SQL Editor. Safe to re-run.
-- Push the images/ folder to GitHub first so Netlify serves the new files.

update public.posts
set image_url = '/images/life-and-death.jpe'
where title = 'Life and Death';

update public.posts
set image_url = '/images/reminiscing-man.jpg'
where title = 'What Had Become Of Me...?';

update public.posts
set image_url = '/images/poetry-fragile-eternal.png'
where title = 'Poetry; fragile, eternal, infinitely bright.';

update public.posts
set image_url = '/images/martial-arts.jpe'
where title = 'Summary of The Book of Five Rings';

update public.posts
set image_url = '/images/maybe-loop.png'
where title = 'Maybe;';

update public.posts
set image_url = '/images/beloved.jpeg'
where title = 'Beloved';

update public.posts
set image_url = '/images/Gemini_Generated_Image_w471vuw471vuw471.png'
where title = 'Where It All Began';

update public.posts
set image_url = '/images/a-beginning.jpg'
where title = 'A beginning';

update public.posts
set image_url = '/images/fragments-of-bonding.jpg'
where title = 'Fragments of Bonding';

update public.posts
set image_url = '/images/strangers-again.jpg'
where title = 'Strangers Again';

update public.posts
set image_url = '/images/waiting.png'
where title = 'Waiting...';
