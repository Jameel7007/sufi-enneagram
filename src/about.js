import { POINTS } from './content.js';
const rows = [9, 3, 6].map((v) => {
  const [o, u] = v === 9 ? [1, 8] : v === 3 ? [4, 2] : [7, 5];
  const cell = (n) => `<td>${n}. ${POINTS[n].name}<br><span class="fa" lang="fa" dir="rtl">${POINTS[n].fa}</span></td>`;
  return `<tr><th scope="row">${v === 9 ? 'Reason' : v === 3 ? 'Anger' : 'Desire'}</th>${cell(o)}${cell(u)}${cell(v)}<td>${v === 9 ? 'Wisdom' : v === 3 ? 'Courage' : 'Temperance'}</td></tr>`;
}).join('');
export const ABOUT = `<div class="sheet"><button class="close" type="button">Close</button>
<h2 id="about-title">What this is, and how sure we can be</h2>
<p>This is Laleh Bakhtiar’s Sufi Enneagram, built as an object you can fold. She called the figure the Sign of the Presence of God, <i lang="ar-Latn">wajh Allāh</i>, and read it as a map of moral healing. In her reading nobody is a number: staying attached to a point on the rim is the problem.</p>
<h3>The nine points</h3>
<div class="scroll"><table><thead><tr><th scope="col">Power</th><th scope="col">Too much</th><th scope="col">Too little</th><th scope="col">Missing</th><th scope="col">In balance</th></tr></thead><tbody>${rows}</tbody></table></div>
<p>The layout and signs come from Bakhtiar’s published diagram. The names of the illnesses are those of the Persian philosopher Naṣīr al-Dīn al-Ṭūsī (1201–1274), from his ethics, the <i lang="fa-Latn">Akhlāq-i Nāṣirī</i>. Aristotle and Miskawayh had counted only excess and deficiency. Ṭūsī added a third way to fall ill, which Bakhtiar credits with turning six points into nine.</p>
<p>The two sources differ on that third kind. Bakhtiar calls it a complete lack of the virtue. For Ṭūsī it is a power whose quality has gone bad, <i lang="fa-Latn">radāʾat</i>. Setting his names on her points is a pairing made for this piece.</p>
<h3>Is it really Sufi?</h3>
<p>The ideas are old. The drawing may not be. The nine-pointed figure enters the public record with G. I. Gurdjieff, who showed it to his groups in Russia in 1916, and I found no confirmed earlier drawing. Bakhtiar believed that he learned it from Sufis in Central Asia. That is her argument, not a settled fact.</p>
<p>The Naqshbandi order has its own account, given in Shaykh Muhammad Hisham Kabbani’s history of the order. In it, Gurdjieff is granted a vision of the Nine Points while with Shaykh ʿAbdullāh al-Dāghistānī. Those points are on the human chest, and the Shaykh says there is no permission to use them. They are not what this instrument shows.</p>
<p>The nine personality types are separate again. They come from Oscar Ichazo and Claudio Naranjo, in the 1970s.</p>
<h3>Why the leaves fold</h3>
<p>The rim point for a missing virtue and the inner point for the same virtue in balance are exact mirror images. The mirror is the straight line between too much and too little. With the circle’s radius as 1, the hinge is cos 40° from the centre, the inner point is 1 ÷ (2 cos 20°), and reflecting one gives exactly 1. So each leaf, turned over its hinge, lands on the virtue with nothing left over.</p>
<p>That is a fact about the geometry. Making it a hinge, and giving it this meaning, is this piece’s own idea.</p>
<h3>The object</h3>
<p>No such instrument is known. It is imagined in the inlaid brass of Ṭūsī’s own time and region, thirteenth-century Khorasan: silver, copper and gold wire set in black compound, over a ring-punched ground. The candle and the noon sun come from an image of Rūmī’s that Bakhtiar cites, on reason and direct knowledge.</p>
<h3>Sources</h3>
<ul>
<li><a href="https://ignaciodarnaude.es/wp-content/uploads/2025/08/Gurdjieff-Enneagram-1.pdf" target="_blank" rel="noopener">Laleh Bakhtiar interviewed by Jim Gomez</a>, with her diagrams</li>
<li><a href="https://www.sufienneagram.com/overview.html" target="_blank" rel="noopener">The Sufi Enneagram: overview</a></li>
<li><a href="https://www.shiavault.com/books/a-history-of-muslim-philosophy-volume-1-book-3/chapters/23-chapter-29-nasir-al-din-tusi/" target="_blank" rel="noopener">“Naṣīr al-Dīn Ṭūsī”, in <cite>A History of Muslim Philosophy</cite></a>, for the nine illnesses</li>
<li><a href="https://legacy.nurmuhammad.com/HeartLevels/LataifGalb/gsdagestanion9points.htm" target="_blank" rel="noopener">The Naqshbandi account of the Nine Points</a></li>
<li><a href="https://link.springer.com/chapter/10.1007/978-3-030-61788-2_10" target="_blank" rel="noopener">“Sufism and the Enneagram”</a> (Springer), on the modern personality system</li>
</ul></div>`;
