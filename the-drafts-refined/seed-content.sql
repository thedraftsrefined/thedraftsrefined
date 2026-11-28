-- =========================================================
-- Your Substack posts + the Note poem
-- Run this AFTER schema.sql and AFTER creating the creator account
-- =========================================================

insert into public.posts (type, title, excerpt, body, image_url, views, likes, favorites, created_at) values
(
  'poem',
  'What Had Become Of Me...?',
  'In the darkest nights, in the deepest seas, without light, without oxygen, I survived…',
  E'In the darkest nights,
in the deepest seas,
without light,
without oxygen,
I survived…

Somehow, staying afloat…
I survived…

Like the brightest light,
like the purest air,
through the dark,
through the deep,
you came along…

Glowing and alive…
You came along…

Together, a bright flame,
together, a rush of air,
together, together, together…
Always and forever,
or so I thought…

The ship sails—steadily.
Paths divide, promising a return.

Together… a shared dream,
reaching across the dark,
counting cold nights and lonely days,
wondering what had become of us… of you
longing to laugh with mingled breath once again

Wondering… wondering… wondering…

What could have been,
what could still become
of me…?',
  null,
  1, 1, 0,
  '2026-07-27T12:00:00Z'
),
(
  'poem',
  'Life and Death',
  'The hours we let go; measured in breath',
  E'From the first breath;
the fluorescents hum,
the clock ticks—consistent and rhythmic.
Voices murmur, chuckle, and congratulate
the warm skin, tiny feet, and innocent eyes.

The same clock ticks—louder and quicker.
Voices grumble and complain
about mistakes and inconveniences.
Fate, the economy, politics, and the people,
stand accused.
The voices hide—
forgetting goals, escaping issues,
yet mending none.

Still the mind hopes and wishes;
refusing the present,
dissatisfied.
The same blind eyes blaming,
the same closed ears muttering.

Yet the clock ticks;
consistent and rhythmic,
now slower and quieter.

Eyes close, slowly and unannounced.
Pride silences apologies.
Hearts grow heavy with unsaid words.
Skin that once was warm grows cold,
breathing slows, losing rhythm.

The ticking ceases.
Eyes shut forever.
Breathing stops.
Tears fall—some genuine, some assumed.
From warm crib to softened bed to hard coffin,
wanting and asking for everything,
yet gaining and leaving nothing.

Six feet under;
empty of contentment,
of every claim.
The accounting begins;
what was cherished,
what was wasted,
what still might have been.',
  null,
  1, 1, 0,
  '2026-07-26T12:00:00Z'
),
(
  'note',
  'Summary of The Book of Five Rings',
  'A Chapter-by-Chapter Description of Musashi’s Way and Self-Mastery',
  E'I apologize if there are any errors or incorrect claims in this post. Please feel free to let me know.

#### Introduction

‘The Book of Five Rings’ written by Miyamoto Musashi in the 1640s, outlines the Way of strategy through five elements: Earth, Water, Fire, Wind, and Void. This summary is from William Scott Wilson’s translation.

Musashi had one goal: victory, in combat and in life. His discipline and teachings transcend martial arts and apply to real situations. Eliminating fear and living in a straightforward way is what Musashi (and writers such as Takuan Soho and Yamamoto Tsunetomo) teach us.

#### The Earth Chapter
Musashi provides an outline of the Way of Martial Arts. The way of martial arts is overcoming your opponent in every event. He compares the martial artist to a carpenter — both require great skill, responsibility, and attention to the whole structure.

#### The Water Chapter
Water is the model for the mind: fluid and pure. Keep the mind in the exact center. Distinguish between seeing and observing. Practice the five stances and make body and mind flexible.

#### The Fire Chapter
Battle is like fire. There are three initiatives: Attacking, Waiting, and Body-Body. Know the moment the opponent collapses and strike before recovery. Have the head of a rat and the neck of a bull.

#### The Wind Chapter
“If you do not know others, it is difficult to understand yourself.” Other styles often treat martial arts as performance. Prefer no single weapon or speed; stay within the beat.

#### The Emptiness Chapter
True Emptiness is to know the nonexistent by knowing the existent. A polished mind, sharp observation, and focused vision.

In Emptiness exists Good but no Evil.
Wisdom is Existence.
Principle is Existence.
The Way is Existence.
The Mind is Emptiness.

#### Conclusion
Practice. Consistent, patient practice. Thought alone will not move us forward; it must be done and practiced in parallel.',
  null,
  2, 1, 0,
  '2026-07-30T12:00:00Z'
),
(
  'poem',
  'Poetry; fragile, eternal, infinitely bright.',
  'As the pen dips in the red ink from the beating heart…',
  E'As the pen dips in the red ink
from the beating heart,
feelings rise with love''s fire
or loathing''s burn.
Souls mend as growth takes flight
with courage and fear, sorrow and joy.
As the pages fill with words—true and bare,
the world dissolves in still air.
Time stands still as light meets the darkness;
quiet defeat unfolds as the shadows gently yield.
O Poetry, voice of the quiet
where no opinion lies broken, no truth remains unspoken.
O Poetry, holder of words and dreams
you grant them wings, life and breath,
fragile, eternal, infinitely bright.',
  '/images/poetry-fragile-eternal.png',
  1, 1, 0,
  '2026-07-28T12:00:00Z'
);
