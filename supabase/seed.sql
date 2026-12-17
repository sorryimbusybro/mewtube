-- =============================================================================
-- Mewtube seed data (generated from src/data/demo.ts by scripts/generate-seed.mjs)
-- Run after schema.sql. Safe to run more than once (on conflict do nothing).
-- =============================================================================

-- Categories
insert into public.categories (id, name, sort_order) values
  ('all', 'All', 0),
  ('music', 'Music', 1),
  ('gaming', 'Gaming', 2),
  ('live', 'Live', 3),
  ('news', 'News', 4),
  ('sports', 'Sports', 5),
  ('learning', 'Learning', 6),
  ('comedy', 'Comedy', 7),
  ('podcasts', 'Podcasts', 8),
  ('cooking', 'Cooking', 9),
  ('travel', 'Travel', 10),
  ('tech', 'Technology', 11),
  ('fashion', 'Fashion', 12),
  ('science', 'Science', 13)
on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;

-- Channels
insert into public.channels (id, owner_id, handle, name, avatar_url, banner_url, description, subscribers_count, is_verified, created_at) values
  ('ch-studio-nimbus', null, '@studionimbus', 'Studio Nimbus', 'https://picsum.photos/seed/mewtube-avatar-studio-nimbus/128/128', 'https://picsum.photos/seed/mewtube-banner-studio-nimbus/1600/300', 'Animated short films, behind-the-scenes looks and remastered classics.', 318000, false, now() - interval '1400 days'),
  ('ch-nova-beats', null, '@novabeats', 'Nova Beats', 'https://picsum.photos/seed/mewtube-avatar-nova-beats/128/128', 'https://picsum.photos/seed/mewtube-banner-nova-beats/1600/300', 'Lo-fi, synthwave and focus music for work, study and late-night drives.', 1920000, true, now() - interval '1150 days'),
  ('ch-questline', null, '@questline', 'Questline', 'https://picsum.photos/seed/mewtube-avatar-questline/128/128', 'https://picsum.photos/seed/mewtube-banner-questline/1600/300', 'Let us plays, speedruns and deep dives into the games you love.', 4310000, true, now() - interval '1820 days'),
  ('ch-pixelpaws', null, '@pixelpaws', 'PixelPaws', 'https://picsum.photos/seed/mewtube-avatar-pixelpaws/128/128', 'https://picsum.photos/seed/mewtube-banner-pixelpaws/1600/300', 'Practical web development, desk setups and tools for builders.', 2840000, true, now() - interval '1600 days'),
  ('ch-cozy-kitchen', null, '@thecozykitchen', 'The Cozy Kitchen', 'https://picsum.photos/seed/mewtube-avatar-cozy-kitchen/128/128', 'https://picsum.photos/seed/mewtube-banner-cozy-kitchen/1600/300', 'Simple, comforting recipes you can make on a weeknight.', 1150000, true, now() - interval '980 days'),
  ('ch-trailmix', null, '@trailmix', 'TrailMix Travel', 'https://picsum.photos/seed/mewtube-avatar-trailmix/128/128', 'https://picsum.photos/seed/mewtube-banner-trailmix/1600/300', 'Road trips, carry-on packing and slow travel around the world.', 862000, false, now() - interval '870 days'),
  ('ch-orbital-brief', null, '@orbitalbrief', 'Orbital Brief', 'https://picsum.photos/seed/mewtube-avatar-orbital-brief/128/128', 'https://picsum.photos/seed/mewtube-banner-orbital-brief/1600/300', 'Clear, calm explainers on the news, climate and space.', 3050000, true, now() - interval '1300 days'),
  ('ch-laughing-labs', null, '@laughinglabs', 'Laughing Labs', 'https://picsum.photos/seed/mewtube-avatar-laughing-labs/128/128', 'https://picsum.photos/seed/mewtube-banner-laughing-labs/1600/300', 'Sketches, pranks, podcasts and other experiments that went too far.', 640000, false, now() - interval '760 days'),
  ('ch-field-notes', null, '@fieldnotes', 'Field Notes', 'https://picsum.photos/seed/mewtube-avatar-field-notes/128/128', 'https://picsum.photos/seed/mewtube-banner-field-notes/1600/300', 'Short, visual lessons in physics, history and how things work.', 512000, true, now() - interval '1090 days'),
  ('ch-ironpulse', null, '@ironpulse', 'IronPulse Sports', 'https://picsum.photos/seed/mewtube-avatar-ironpulse/128/128', 'https://picsum.photos/seed/mewtube-banner-ironpulse/1600/300', 'Highlights, training guides and stories from the world of sport.', 2270000, true, now() - interval '1500 days')
on conflict (id) do nothing;

-- Videos
insert into public.videos (id, channel_id, title, description, thumbnail_url, video_url, duration_seconds, category_id, tags, views_count, likes_count, dislikes_count, comments_count, published_at, created_at, visibility, is_short) values
  ('mqBBBFull01', 'ch-studio-nimbus', 'Big Buck Bunny — The Full Animated Short (Remastered)', 'A gentle giant rabbit wakes up to a beautiful morning, until three woodland bullies ruin his day. What follows is a sweet, funny and beautifully animated tale of oversized revenge.

This remastered cut is presented in full for free. It is one of the most loved open movies ever made and a perfect way to test the Mewtube player: seek, change speed, go fullscreen and more.

Animation by Blender Foundation. Licensed under Creative Commons Attribution 3.0.', 'https://picsum.photos/seed/mewtube-mqBBBFull01/640/360', 'https://archive.org/download/BigBuckBunny_124/Content/big_buck_bunny_720p_surround.mp4', 596, 'comedy', array['animation', 'short film', 'blender', 'big buck bunny', 'open movie']::text[], 18400000, 642000, 4100, 1248, now() - interval '420 days', now() - interval '420 days', 'public', false),
  ('mqSintelFl01', 'ch-studio-nimbus', 'Sintel — A Journey Across the Mountains (Full Animated Film)', 'A lonely young woman named Sintel travels across harsh mountains and deserts to find the dragon she once nursed back to health. A quiet, emotional fantasy film about loyalty and loss.

Sintel is an open movie produced by the Blender Foundation. Watch it in full here and try the theater mode for a wider view.

Licensed under Creative Commons Attribution 3.0.', 'https://picsum.photos/seed/mewtube-mqSintelFl01/640/360', 'https://archive.org/download/Sintel/sintel-2048-surround.mp4', 888, 'travel', array['animation', 'fantasy', 'short film', 'dragon', 'open movie']::text[], 9700000, 318000, 2600, 764, now() - interval '380 days', now() - interval '380 days', 'public', false),
  ('mqElephDr01', 'ch-studio-nimbus', 'Elephants Dream — Inside the Surreal Machine World (Full Film)', 'Two strangers explore a vast, strange mechanical world that seems to be alive. Elephants Dream is the first open movie ever made and still one of the boldest.

A surreal mix of design, sound and story. Best watched with headphones.

Licensed under Creative Commons Attribution 2.5.', 'https://picsum.photos/seed/mewtube-mqElephDr01/640/360', 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4', 654, 'science', array['animation', 'sci-fi', 'surreal', 'open movie', 'blender']::text[], 6200000, 187000, 3100, 412, now() - interval '350 days', now() - interval '350 days', 'public', false),
  ('mqTearStl01', 'ch-studio-nimbus', 'Tears of Steel — Robots, Love and Amsterdam (Full Sci-Fi Film)', 'In a future Amsterdam, a group of scientists and actors try to save the world from robots using a very unusual plan. Tears of Steel mixes live action with visual effects in a way that still looks great.

A full sci-fi short film produced by the Blender Institute.

Licensed under Creative Commons Attribution 3.0.', 'https://picsum.photos/seed/mewtube-mqTearStl01/640/360', 'https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4', 734, 'tech', array['sci-fi', 'short film', 'vfx', 'robots', 'open movie']::text[], 5800000, 204000, 1900, 538, now() - interval '300 days', now() - interval '300 days', 'public', false),
  ('mqLiveLofi1', 'ch-nova-beats', 'Mewtube Live: Sunset Sessions — Chill Beats (Full Replay)', 'Missed the stream? Here is the full replay of Sunset Sessions. Warm pads, soft drums and no talking. Perfect for winding down.

Follow Nova Beats to catch the next live session. New mixes every Friday.', 'https://picsum.photos/seed/mewtube-mqLiveLofi1/640/360', 'https://download.samplelib.com/mp4/sample-30s.mp4', 30, 'live', array['live', 'lofi', 'chill', 'replay', 'sunset']::text[], 3210000, 98000, 700, 356, now() - interval '1 days', now() - interval '1 days', 'public', false),
  ('mqMidnight1', 'ch-nova-beats', 'Midnight Drive — Synthwave Mix for Late Night Coding', 'Retro synths, steady drums and a lot of neon. This mix was made for long nights at the keyboard.

Tracklist in the comments. Headphones recommended.', 'https://picsum.photos/seed/mewtube-mqMidnight1/640/360', 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4', 10, 'music', array['synthwave', 'mix', 'coding', 'night drive', 'electronic']::text[], 1480000, 61000, 420, 214, now() - interval '45 days', now() - interval '45 days', 'public', false),
  ('mqFocusFlow1', 'ch-nova-beats', 'Deep Focus Piano — 10 Minutes to Clear Your Head', 'Soft piano loops with a little room noise. Start it, close your tabs and get something done.

Part of the Nova Beats focus series.', 'https://picsum.photos/seed/mewtube-mqFocusFlow1/640/360', 'https://download.samplelib.com/mp4/sample-20s.mp4', 20, 'music', array['piano', 'focus', 'study', 'instrumental']::text[], 2140000, 87000, 510, 301, now() - interval '21 days', now() - interval '21 days', 'public', false),
  ('mqBassDrop01', 'ch-nova-beats', 'How We Produced Our First Bass Drop (Studio Session)', 'We open the project file and show every layer behind our first big drop: the sub, the saw stack, the sidechain and the reverb that ties it together.

Free preset pack link in the description of the original upload.', 'https://picsum.photos/seed/mewtube-mqBassDrop01/640/360', 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_2MB.mp4', 10, 'music', array['music production', 'bass', 'studio', 'fl studio', 'tutorial']::text[], 412000, 19800, 160, 97, now() - interval '9 days', now() - interval '9 days', 'public', false),
  ('mqSpeedrun01', 'ch-questline', 'Speedrunning the Quiet Library — World Record Attempt', 'No talking, no shortcuts, just pure movement. We try to break the record in the Quiet Library chapter of the game.

Timestamps for every split are in the pinned comment.', 'https://picsum.photos/seed/mewtube-mqSpeedrun01/640/360', 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4', 10, 'gaming', array['speedrun', 'world record', 'gameplay', 'indie game']::text[], 742000, 34800, 310, 144, now() - interval '6 days', now() - interval '6 days', 'public', false),
  ('mqBossFight1', 'ch-questline', 'We Beat the Final Boss Without Taking Damage', 'It took 214 tries. Here is the clean run: no hits, no healing, just timing.

We break down the three attack patterns that matter after the fight.', 'https://picsum.photos/seed/mewtube-mqBossFight1/640/360', 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_5MB.mp4', 10, 'gaming', array['boss fight', 'no hit run', 'gaming', 'challenge']::text[], 2130000, 121000, 640, 528, now() - interval '13 days', now() - interval '13 days', 'public', false),
  ('mqGameDev001', 'ch-pixelpaws', 'I Made a Game in 48 Hours — Here''s What Broke', 'A weekend game jam, too much coffee and one bug that cost me four hours. I walk through the scope, the tools and the three things I would do differently.

Source code is on GitHub.', 'https://picsum.photos/seed/mewtube-mqGameDev001/640/360', 'https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4', 10, 'gaming', array['game dev', 'game jam', 'indie', 'programming', '48 hours']::text[], 956000, 51200, 290, 233, now() - interval '4 days', now() - interval '4 days', 'public', false),
  ('mqWebPerf01', 'ch-pixelpaws', 'Why Your Website Feels Slow (And How to Fix It)', 'Your site can load in under a second and still feel sluggish. In this video we measure the three things users actually notice and fix each one with small, practical changes.

Chapters:
0:00 It is not the bundle size
1:12 Layout shift
2:40 Input delay
4:05 The checklist', 'https://picsum.photos/seed/mewtube-mqWebPerf01/640/360', 'https://media.w3.org/2010/05/video/movie_300.mp4', 300, 'tech', array['web development', 'performance', 'javascript', 'frontend']::text[], 1620000, 74300, 380, 312, now() - interval '11 days', now() - interval '11 days', 'public', false),
  ('mqReactTips', 'ch-pixelpaws', 'React in 2026: 7 Patterns I Actually Use Every Day', 'Forget the hype. These are the seven React patterns that show up in my real projects: small components, server state, derived state, and more.

Written version on the blog.', 'https://picsum.photos/seed/mewtube-mqReactTips/640/360', 'https://download.samplelib.com/mp4/sample-15s.mp4', 16, 'tech', array['react', 'typescript', 'frontend', 'patterns', 'web development']::text[], 684000, 38900, 210, 186, now() - interval '3 days', now() - interval '3 days', 'public', false),
  ('mqDeskSetup', 'ch-pixelpaws', 'My Minimal Desk Setup Tour — 2026 Edition', 'One monitor, one cable and a lot of empty space. Here is everything on my desk and why I removed the rest.

Full parts list below.', 'https://picsum.photos/seed/mewtube-mqDeskSetup/640/360', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 5, 'tech', array['desk setup', 'minimal', 'workspace', 'productivity', 'gear']::text[], 523000, 24100, 180, 121, now() - interval '27 days', now() - interval '27 days', 'public', false),
  ('mqNewsBrief1', 'ch-orbital-brief', 'Morning Brief: The 5 Stories That Matter Today', 'The five stories our editors are following this morning, explained in plain language in under five minutes.

Sources are linked in the description of each story on our site.', 'https://picsum.photos/seed/mewtube-mqNewsBrief1/640/360', 'https://download.samplelib.com/mp4/sample-15s.mp4', 16, 'news', array['news', 'morning brief', 'daily', 'explainer']::text[], 388000, 14200, 340, 164, now() - interval '0 days', now() - interval '0 days', 'public', false),
  ('mqClimate001', 'ch-orbital-brief', 'What the New Climate Report Actually Says', 'Headlines were loud, the report was quiet. We read all 120 pages so you do not have to. Here are the four findings that matter and what they do not mean.

Full report link in the pinned comment.', 'https://picsum.photos/seed/mewtube-mqClimate001/640/360', 'https://download.samplelib.com/mp4/sample-20s.mp4', 20, 'news', array['climate', 'news', 'report', 'explainer', 'science']::text[], 811000, 41300, 920, 407, now() - interval '8 days', now() - interval '8 days', 'public', false),
  ('mqJellyDeep', 'ch-field-notes', 'Under the Waves: Why Jellyfish Rule the Deep', 'Jellyfish have no brain, no heart and no bones. They also survived five mass extinctions. Here is what makes them so good at staying alive.

Part of the Field Notes ocean series.', 'https://picsum.photos/seed/mewtube-mqJellyDeep/640/360', 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4', 10, 'science', array['ocean', 'jellyfish', 'biology', 'science', 'nature']::text[], 1910000, 104000, 460, 389, now() - interval '18 days', now() - interval '18 days', 'public', false),
  ('mqFootball1', 'ch-ironpulse', 'Last-Minute Winner — Full Match Highlights', 'A tense match, a late substitution and one moment of magic in stoppage time. Watch every key moment from the final 15 minutes and the build-up to the winner.

Match stats in the pinned comment.', 'https://picsum.photos/seed/mewtube-mqFootball1/640/360', 'https://vjs.zencdn.net/v/oceans.mp4', 47, 'sports', array['football', 'highlights', 'soccer', 'match', 'winner']::text[], 3450000, 132000, 2100, 845, now() - interval '2 days', now() - interval '2 days', 'public', false),
  ('mqRunner001', 'ch-ironpulse', 'Couch to 5K: The Only Training Plan You Need', 'Three runs a week, thirty minutes each. This is the simple plan we recommend to every new runner, with tips for shoes, pace and staying motivated.

Download the plan below.', 'https://picsum.photos/seed/mewtube-mqRunner001/640/360', 'https://download.samplelib.com/mp4/sample-30s.mp4', 30, 'sports', array['running', '5k', 'training', 'fitness', 'beginners']::text[], 1270000, 58600, 330, 247, now() - interval '33 days', now() - interval '33 days', 'public', false),
  ('mqPhysics01', 'ch-field-notes', 'The Physics of Why Planes Stay Up', 'Most explanations of lift get one thing wrong. In this short lesson we look at air flow, wing shape and Newton to explain how a heavy metal tube stays in the sky.

Great for students and curious adults.', 'https://picsum.photos/seed/mewtube-mqPhysics01/640/360', 'https://media.w3.org/2010/05/bunny/trailer.mp4', 33, 'learning', array['physics', 'planes', 'flight', 'learning', 'science']::text[], 2890000, 143000, 610, 693, now() - interval '56 days', now() - interval '56 days', 'public', false),
  ('mqHistory01', 'ch-field-notes', 'A History of the Printing Press — From Workshop to World Change', 'One machine changed who could read, what they could read and how fast ideas spread. Here is how the printing press went from a workshop experiment to a world-changing tool.', 'https://picsum.photos/seed/mewtube-mqHistory01/640/360', 'https://media.w3.org/2010/05/bunny/movie.mp4', 596, 'learning', array['history', 'printing press', 'learning', 'invention']::text[], 1120000, 54300, 280, 208, now() - interval '74 days', now() - interval '74 days', 'public', false),
  ('mqHistory02', 'ch-field-notes', 'History''s Strangest Maps', 'A map with sea monsters, a map that is upside down and a map that is mostly blank. Three strange maps and the stories behind them.', 'https://picsum.photos/seed/mewtube-mqHistory02/640/360', 'https://download.samplelib.com/mp4/sample-10s.mp4', 10, 'learning', array['history', 'maps', 'cartography', 'learning']::text[], 470000, 23100, 140, 95, now() - interval '12 days', now() - interval '12 days', 'public', false),
  ('mqPasta0001', 'ch-cozy-kitchen', 'Creamy Garlic Pasta in 15 Minutes', 'One pan, seven ingredients and dinner is done. This is our go-to creamy garlic pasta for busy nights.

Ingredients:
- 200g pasta
- 4 garlic cloves
- 150ml cream
- Parmesan, butter, parsley, salt, pepper

Full recipe on our site.', 'https://picsum.photos/seed/mewtube-mqPasta0001/640/360', 'https://download.samplelib.com/mp4/sample-15s.mp4', 16, 'cooking', array['pasta', 'recipe', 'dinner', 'quick meal', 'garlic']::text[], 2340000, 118000, 720, 562, now() - interval '15 days', now() - interval '15 days', 'public', false),
  ('mqRamen0001', 'ch-cozy-kitchen', 'I Tried Ramen for 30 Days — Here''s the Best Bowl', 'Thirty bowls later, we have opinions. We compare broth, noodles and toppings from simple weeknight versions to a weekend project bowl.

Jump to 6:20 for our winning recipe.', 'https://picsum.photos/seed/mewtube-mqRamen0001/640/360', 'https://download.samplelib.com/mp4/sample-30s.mp4', 30, 'cooking', array['ramen', 'cooking', 'challenge', 'recipe', 'noodles']::text[], 987000, 47200, 290, 277, now() - interval '29 days', now() - interval '29 days', 'public', false),
  ('mqPrank0001', 'ch-laughing-labs', 'We Pranked Our Editor With a Fake Meeting', 'Our editor has been asking for a "quick sync" all month. So we booked one. In a room with a cake and a very confused intern.

No editors were harmed in the making of this video.', 'https://picsum.photos/seed/mewtube-mqPrank0001/640/360', 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_2MB.mp4', 10, 'comedy', array['prank', 'comedy', 'office', 'sketch', 'funny']::text[], 1540000, 92400, 830, 441, now() - interval '7 days', now() - interval '7 days', 'public', false),
  ('mqPodcast01', 'ch-laughing-labs', 'Two Cats and a Microphone — Ep. 12: Building in Public', 'This week we talk about shipping small, showing your work early and why our first three episodes were recorded in a closet.

New episodes every Tuesday. Audio version wherever you listen.', 'https://picsum.photos/seed/mewtube-mqPodcast01/640/360', 'https://download.samplelib.com/mp4/sample-20s.mp4', 20, 'podcasts', array['podcast', 'comedy', 'building in public', 'talk show']::text[], 286000, 12400, 95, 134, now() - interval '5 days', now() - interval '5 days', 'public', false),
  ('mqRoadtrip1', 'ch-trailmix', '7 Days on the Road: Pacific Coast Highway', 'Seven days, 1,100 kilometres and too many scenic stops to count. Here is our full route along the Pacific Coast Highway with campsites, food stops and budget breakdown.

Map link below.', 'https://picsum.photos/seed/mewtube-mqRoadtrip1/640/360', 'https://media.w3.org/2010/05/sintel/trailer.mp4', 52, 'travel', array['road trip', 'travel', 'pacific coast', 'van life', 'usa']::text[], 1320000, 64700, 350, 258, now() - interval '19 days', now() - interval '19 days', 'public', false),
  ('mqPacking01', 'ch-trailmix', 'How to Pack a Carry-On for 2 Weeks', 'Everything I took for two weeks in one small bag. The packing list, the tricks that actually save space and the two things I always regret bringing.', 'https://picsum.photos/seed/mewtube-mqPacking01/640/360', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 5, 'travel', array['packing', 'carry-on', 'travel tips', 'minimal travel']::text[], 764000, 36900, 210, 143, now() - interval '24 days', now() - interval '24 days', 'public', false),
  ('mqStyleLook1', 'ch-studio-nimbus', '5 Wardrobe Essentials That Always Work', 'Five pieces, endless outfits. Our stylist explains why a good white shirt, dark trousers and a structured jacket never go out of style, with three ways to wear each.', 'https://picsum.photos/seed/mewtube-mqStyleLook1/640/360', 'https://test-videos.co.uk/vids/sintel/mp4/h264/360/Sintel_360_10s_1MB.mp4', 10, 'fashion', array['fashion', 'style', 'wardrobe', 'essentials', 'outfit']::text[], 598000, 26400, 230, 118, now() - interval '16 days', now() - interval '16 days', 'public', false),
  ('mqShort001', 'ch-nova-beats', 'Three seconds of calm before the beat drops 🎧', 'A tiny sunset loop from the next Nova Beats mix. Full track on the channel.', 'https://picsum.photos/seed/mewtube-short-mqShort001/360/640', 'https://download.samplelib.com/mp4/sample-10s.mp4', 10, 'music', array['shorts', 'lofi', 'loop']::text[], 2400000, 185000, 900, 312, now() - interval '2 days', now() - interval '2 days', 'public', true),
  ('mqShort002', 'ch-laughing-labs', 'POV: you try to explain your code to a cat 🐈', 'The cat understood more than the product manager did. #shorts', 'https://picsum.photos/seed/mewtube-short-mqShort002/360/640', 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', 10, 'comedy', array['shorts', 'comedy', 'cat']::text[], 5100000, 412000, 2400, 890, now() - interval '3 days', now() - interval '3 days', 'public', true),
  ('mqShort003', 'ch-questline', 'This boss dodge pattern took 200 tries 😤 #shorts', 'One perfect dodge loop. The full guide is on the channel.', 'https://picsum.photos/seed/mewtube-short-mqShort003/360/640', 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4', 10, 'gaming', array['shorts', 'gaming', 'boss fight']::text[], 8900000, 693000, 5100, 1204, now() - interval '1 days', now() - interval '1 days', 'public', true),
  ('mqShort004', 'ch-field-notes', 'Why the sky turns orange at sunset 🌇 #shorts', 'Rayleigh scattering in ten seconds. More in the full lesson.', 'https://picsum.photos/seed/mewtube-short-mqShort004/360/640', 'https://download.samplelib.com/mp4/sample-15s.mp4', 15, 'learning', array['shorts', 'science', 'sunset']::text[], 1700000, 129000, 600, 208, now() - interval '4 days', now() - interval '4 days', 'public', true),
  ('mqShort005', 'ch-cozy-kitchen', 'One-pan garlic pasta in 15 seconds 🍝 #shorts', 'Full recipe video is linked on the channel.', 'https://picsum.photos/seed/mewtube-short-mqShort005/360/640', 'https://download.samplelib.com/mp4/sample-20s.mp4', 20, 'cooking', array['shorts', 'cooking', 'pasta']::text[], 3800000, 274000, 1300, 540, now() - interval '5 days', now() - interval '5 days', 'public', true)
on conflict (id) do nothing;

-- Comments (seeded demo commenters are not auth users, so author_id stays null)
-- The counters above are already included in the seeded videos.comments_count.
insert into public.comments (id, video_id, author_id, author_name, author_avatar_url, content, likes_count, parent_id, created_at) values
  ('cmt-0001', 'mqBBBFull01', null, '@MiaDraws', 'https://picsum.photos/seed/mewtube-avatar-commenter-mia/128/128', 'The remaster looks so clean. That opening shot with the butterfly still holds up after all these years.', 342, null, now() - interval '12 days'),
  ('cmt-0002', 'mqBBBFull01', null, '@nightowl_ben', 'https://picsum.photos/seed/mewtube-avatar-commenter-ben/128/128', 'Came for the bunny, stayed for the squirrel revenge plot. 10/10.', 118, null, now() - interval '9 days'),
  ('cmt-0003', 'mqMidnight1', null, '@sofia.codes', 'https://picsum.photos/seed/mewtube-avatar-commenter-sofia/128/128', 'This is on repeat while I finish my side project. The bassline at the halfway point is perfect.', 64, null, now() - interval '5 days'),
  ('cmt-0004', 'mqMidnight1', null, '@dev_marcus', 'https://picsum.photos/seed/mewtube-avatar-commenter-marcus/128/128', 'Tracklist please! Second track is an instant add to my playlist.', 27, null, now() - interval '4 days'),
  ('cmt-0005', 'mqBossFight1', null, '@pixel_priya', 'https://picsum.photos/seed/mewtube-avatar-commenter-priya/128/128', '214 tries is real dedication. The third phase looks impossible until you see the dodge pattern.', 203, null, now() - interval '6 days'),
  ('cmt-0006', 'mqBossFight1', null, '@questline', 'https://picsum.photos/seed/mewtube-avatar-commenter-questline-official/128/128', 'Timestamps are in the pinned comment. Which boss should we try next?', 88, null, now() - interval '6 days'),
  ('cmt-0007', 'mqWebPerf01', null, '@frontend_finn', 'https://picsum.photos/seed/mewtube-avatar-commenter-finn/128/128', 'The layout shift part finally made it click for me. Sharing this with my whole team.', 156, null, now() - interval '8 days'),
  ('cmt-0008', 'mqWebPerf01', null, '@lena_builds', 'https://picsum.photos/seed/mewtube-avatar-commenter-lena/128/128', 'Would love a follow-up on measuring input delay in the field.', 41, null, now() - interval '7 days'),
  ('cmt-0009', 'mqReactTips', null, '@TypeScriptTara', 'https://picsum.photos/seed/mewtube-avatar-commenter-tara/128/128', 'Pattern 4 saved me a whole weekend of refactoring. Short and useful, no fluff.', 73, null, now() - interval '2 days'),
  ('cmt-0010', 'mqPasta0001', null, '@homecook_ali', 'https://picsum.photos/seed/mewtube-avatar-commenter-ali/128/128', 'Made this tonight with spinach. The whole family asked for it again tomorrow.', 221, null, now() - interval '10 days'),
  ('cmt-0011', 'mqPasta0001', null, '@cozy-kitchen', 'https://picsum.photos/seed/mewtube-avatar-commenter-cozy-kitchen-official/128/128', 'Tip: save a cup of pasta water before draining. It makes the sauce silky.', 96, null, now() - interval '9 days'),
  ('cmt-0012', 'mqFootball1', null, '@touchline_tom', 'https://picsum.photos/seed/mewtube-avatar-commenter-tom/128/128', 'That final ball was unbelievable. Watched the last minute four times.', 187, null, now() - interval '1 days'),
  ('cmt-0013', 'mqRoadtrip1', null, '@wanderlust_yuki', 'https://picsum.photos/seed/mewtube-avatar-commenter-yuki/128/128', 'Adding this exact route to my summer plans. Which campsite was your favourite?', 58, null, now() - interval '14 days'),
  ('cmt-0014', 'mqHistory01', null, '@teacher_dan', 'https://picsum.photos/seed/mewtube-avatar-commenter-dan/128/128', 'Using this in class next week. Perfect length and very clear.', 109, null, now() - interval '30 days'),
  ('cmt-0015', 'mqLiveLofi1', null, '@chillcharlie', 'https://picsum.photos/seed/mewtube-avatar-commenter-charlie/128/128', 'The replay sounds even better than the live stream. Great set!', 34, null, now() - interval '1 days'),
  ('cmt-0016', 'mqJellyDeep', null, '@ocean_ana', 'https://picsum.photos/seed/mewtube-avatar-commenter-ana/128/128', 'I had no idea jellyfish were older than trees. Great video.', 77, null, now() - interval '11 days')
on conflict (id) do nothing;
