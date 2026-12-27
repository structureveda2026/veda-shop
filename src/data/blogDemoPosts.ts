import type { BlogPost } from '../services/blogService';

/** Shown only while Shopify isn't connected. With Shopify, every post comes from Content → Blog posts. */
const post = (p: Omit<BlogPost, 'id' | 'featured' | 'image' | 'authorBio' | 'seoTitle' | 'seoDescription' | 'author'> & { featured?: boolean }): BlogPost => ({
  featured: false,
  ...p,
  id: `demo-${p.handle}`,
  author: 'Veda Store',
  authorBio: '',
  image: null,
  seoTitle: p.title,
  seoDescription: p.excerpt,
});

export const DEMO_POSTS: BlogPost[] = [
  post({
    handle: '5-mukhi-rudraksha-guide',
    title: '5 Mukhi Rudraksha: how to identify, wear and care for it',
    excerpt: 'It is the most common Rudraksha and the one most people begin with. Here is how to check a bead, how it is traditionally worn, and how to keep it for years.',
    tags: ['Rudraksha', 'Buying guides'],
    publishedAt: '2026-12-18T09:00:00+05:30',
    featured: true,
    relatedProducts: ['5-mukhi-rudraksha', '6-mukhi-rudraksha', '7-mukhi-rudraksha', '4-mukhi-rudraksha'],
    contentHtml: `
<p>A Rudraksha is the dried seed of the <em>Elaeocarpus ganitrus</em> tree. The natural lines running from top to bottom divide it into faces, or <strong>mukhi</strong>. A bead with five such lines is a 5 Mukhi, and most beads a tree gives are of this kind. That is why it is easy to find and sensibly priced.</p>
<h2>What it stands for</h2>
<p>Tradition links the 5 Mukhi with Kalagni Rudra, a form of Shiva, and with the planet Jupiter. It is the bead usually chosen for japa malas and for daily wear, by men and women of any age.</p>
<h2>How to check a bead</h2>
<ul>
<li><strong>Follow each line with your eye.</strong> It should run unbroken from the top opening to the bottom.</li>
<li><strong>Look at the surface.</strong> Natural ridges are uneven. Identical, perfectly repeated ridges suggest a moulded bead.</li>
<li><strong>Ask for an X-ray or lab report.</strong> It shows the chambers inside the bead, which should agree with the lines outside.</li>
</ul>
<h3>Why the water test is not enough</h3>
<p>You will often hear that a real Rudraksha sinks and a fake one floats. A genuine bead can float when it is dry or light, and a fake can be weighted to sink. Use the test as a curiosity, not as proof.</p>
<h2>How it is worn</h2>
<ol>
<li>Rinse the bead in clean water, then wipe it dry.</li>
<li>Place it before your home shrine on a Monday or Thursday morning.</li>
<li>Repeat <strong>Om Hreem Namah</strong> 108 times, or simply Om Namah Shivaya.</li>
<li>Wear it on a silk or cotton thread, or in silver or gold, touching the skin.</li>
</ol>
<blockquote><p>A bead you wear every day with attention is worth more than a rare one left in a drawer.</p></blockquote>
<h2>Caring for it</h2>
<p>Keep soap, perfume and chlorinated water away from the bead. Every few months, brush it softly, let it dry in the shade, and rub in a drop of sandalwood or sesame oil. Read more in our <a href="/guides/rudraksha">Rudraksha guide</a>.</p>`,
  }),
  post({
    handle: 'gemstone-by-rashi',
    title: 'Which gemstone goes with your rashi, and when to ask an astrologer',
    excerpt: 'Each rashi has a ruling planet, and each planet has a stone. The table is simple. Deciding whether to wear the stone takes a little more care.',
    tags: ['Gemstones', 'Buying guides'],
    publishedAt: '2026-12-09T09:00:00+05:30',
    relatedProducts: ['yellow-sapphire-pukhraj', 'emerald-panna', 'ruby-manik', 'blue-sapphire-neelam'],
    contentHtml: `
<p>In Jyotish, nine stones correspond to nine planets. Because every rashi is ruled by a planet, each rashi has a stone that belongs to it.</p>
<h2>Rashi, planet and stone</h2>
<table><thead><tr><th>Rashi</th><th>Ruling planet</th><th>Stone</th></tr></thead><tbody>
<tr><td>Mesh, Vrishchik</td><td>Mars</td><td>Red coral (Moonga)</td></tr>
<tr><td>Vrishabh, Tula</td><td>Venus</td><td>Diamond (Heera)</td></tr>
<tr><td>Mithun, Kanya</td><td>Mercury</td><td>Emerald (Panna)</td></tr>
<tr><td>Kark</td><td>Moon</td><td>Pearl (Moti)</td></tr>
<tr><td>Simha</td><td>Sun</td><td>Ruby (Manik)</td></tr>
<tr><td>Dhanu, Meen</td><td>Jupiter</td><td>Yellow sapphire (Pukhraj)</td></tr>
<tr><td>Makar, Kumbh</td><td>Saturn</td><td>Blue sapphire (Neelam)</td></tr>
</tbody></table>
<h2>Moon sign or ascendant?</h2>
<p>Your rashi is the sign the Moon was in when you were born. Many astrologers give more weight to the lagna, the sign rising at that moment, and to where the planet sits in the chart. Two people of the same rashi can therefore be advised differently.</p>
<h2>Before you buy</h2>
<ul><li>Have your birth date, time and place ready for the astrologer.</li><li>Ask for a report from an independent gem lab.</li><li>Ask whether the stone has been heated or treated in any other way.</li></ul>
<p>You can also <a href="/gemstones">browse gemstones by planet</a>.</p>`,
  }),
  post({
    handle: 'shree-yantra-placement',
    title: 'Where to place a Shree Yantra at home',
    excerpt: 'Choose a clean, quiet place where you can sit in front of it. The direction, the surface and a short daily practice, explained.',
    tags: ['Yantra', 'Puja'],
    publishedAt: '2026-11-27T09:00:00+05:30',
    relatedProducts: [],
    contentHtml: `
<p>The Shree Yantra is drawn from nine interlocking triangles around a central point, the bindu. Four point upwards for Shiva and five point downwards for Shakti. It is worshipped as the form of Goddess Tripura Sundari and associated with Lakshmi.</p>
<h2>Choosing the place</h2>
<p>The north-east of the home, the Ishan corner, is traditionally preferred. If your shrine is elsewhere, keep the yantra there. A place you use every day is better than an ideal corner you never visit.</p>
<ul><li>Keep it at or above eye level when you are seated.</li><li>Rest it on a clean cloth, usually red or yellow.</li><li>Place it so that you face east or north while sitting before it.</li></ul>
<h2>A short daily practice</h2>
<ol><li>Wipe the yantra with a dry, soft cloth.</li><li>Light a diya and offer a flower or a little kumkum.</li><li>Look at the bindu for a minute, then repeat your mantra.</li></ol>
<h2>Cleaning copper and brass</h2>
<p>Both metals darken naturally. Lemon with a pinch of salt brightens them; rinse and dry at once so no marks remain. Gold-plated yantras need only a dry cloth. See all <a href="/yantra">yantras</a>.</p>`,
  }),
  post({
    handle: 'simple-daily-puja',
    title: 'A simple daily puja in five offerings',
    excerpt: 'Panchopachara puja needs only sandalwood, flowers, incense, a lamp and something sweet. It fits into ten minutes before the day begins.',
    tags: ['Puja'],
    publishedAt: '2026-11-14T09:00:00+05:30',
    relatedProducts: [],
    contentHtml: `
<p>A full puja has sixteen steps. For daily worship at home, tradition also offers a shorter form with five: the panchopachara.</p>
<h2>What to keep ready</h2>
<p>Sandalwood paste, fresh flowers, incense, a diya with ghee or oil, and fruit or a sweet.</p>
<h2>The five offerings</h2>
<ol><li><strong>Gandha.</strong> Apply sandalwood paste to the deity.</li><li><strong>Pushpa.</strong> Offer flowers.</li><li><strong>Dhupa.</strong> Offer incense.</li><li><strong>Deepa.</strong> Offer the light of the diya.</li><li><strong>Naivedya.</strong> Offer food, then share it as prasad.</li></ol>
<h2>Finishing</h2>
<p>Close with a short aarti and a moment of silence. Never leave a burning lamp unattended. If you would like everything in one box, look at our <a href="/puja-kits">puja kits</a>.</p>`,
  }),
  post({
    handle: 'choosing-a-spiritual-bracelet',
    title: 'Choosing a bracelet: size, material and which hand',
    excerpt: 'Measure your wrist first, then pick the bead. A short guide to finding one you will want to wear every day.',
    tags: ['Bracelets', 'Buying guides'],
    publishedAt: '2026-10-30T09:00:00+05:30',
    relatedProducts: [],
    contentHtml: `
<p>Most returns happen because of size, so begin there.</p>
<h2>Measure your wrist</h2>
<p>Wrap a strip of paper around your wrist, mark where it meets, and measure it against a ruler. Add about 1 cm for a snug fit or 1.5 cm for a loose one. Beads of 10 mm and more need a little extra.</p>
<h2>Pick the bead</h2>
<ul><li><strong>Rudraksha</strong> is light and warm, and suits daily wear.</li><li><strong>Crystal</strong> is heavier and cooler. Quartz varieties resist scratches well.</li><li><strong>Karungali</strong>, or ebony wood, should be kept dry.</li></ul>
<h2>Which hand?</h2>
<p>Customs differ between families and regions. Many people wear Rudraksha on the right wrist, and many wear crystals on the left. If your tradition gives no rule, wear it where it is comfortable. Browse all <a href="/bracelets">bracelets</a>.</p>`,
  }),
  post({
    handle: 'read-a-gemstone-lab-report',
    title: 'How to read a gemstone lab report',
    excerpt: 'Species, weight, treatment and the report number: four lines that tell you what you are really paying for.',
    tags: ['Gemstones'],
    publishedAt: '2026-10-12T09:00:00+05:30',
    relatedProducts: ['blue-sapphire-neelam', 'emerald-panna'],
    contentHtml: `
<p>A lab report describes a stone. It does not judge whether the price is fair or whether the stone suits your chart. Read it for four things.</p>
<h2>Species and variety</h2>
<p>A blue sapphire should read "natural corundum" with the variety "blue sapphire". The words synthetic or lab-grown mean the stone was made, not mined.</p>
<h2>Weight and measurements</h2>
<p>Compare them with the stone in your hand. Labs weigh in carats. Sellers in India often quote ratti, and because the size of a ratti varies between markets, use carats when you compare prices.</p>
<h2>Treatment</h2>
<p>Heating is common in sapphires and rubies, and oiling is common in emeralds. Neither makes a stone fake, but both affect its price, so the report should mention them.</p>
<h2>Report number</h2>
<p>Enter it on the lab's own website and check that the photo and weight match. More on our <a href="/certification">certification page</a>.</p>`,
  }),
];