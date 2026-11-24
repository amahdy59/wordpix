/** Apply the independently screened choices only after exact public receipts exist. */
import fs from "node:fs/promises";
import crypto from "node:crypto";
const root = "output/image-delivery-2026-11-04";
const read = async (p) => JSON.parse(await fs.readFile(p, "utf8"));
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const intakeBytes = await fs.readFile(`${root}/intake.json`);
const intake = JSON.parse(intakeBytes);
const candidates = await read(`${root}/candidate-review.json`);
const vocabulary = await read(`${root}/runtime-vocabulary.json`);
const publication = await read("docs/media/PUBLISHED_IMAGE_DELIVERY_2026-11-04.json");
if (publication.intakeSha256 !== sha(intakeBytes) || publication.verifiedFiles !== publication.expectedFiles || publication.verifiedFiles !== 380)
  throw Error("Incomplete or changed image publication");

// Indices identify the immutable intake, never learner progress or curriculum positions.
// Each description records the visible composition without spelling the assessed label.
const descriptions = {
  7: "A gold-colored chain formed into a closed loop on a dark display cushion.",
  8: "Travelers with bags queue at an airport gate counter beside a waiting aircraft.",
  9: "An open passport displays an entry-permission page on an airport counter.",
  11: "A long marked strip of tarmac extends toward an airport terminal.",
  12: "A man throws an orange ball toward a raised hoop at a fairground game.",
  21: "A bank employee serves a customer across a transaction counter.",
  30: "A customer hands extra cash to a barber across a salon counter.",
  31: "A wooden storage unit with doors and drawers stands beneath a bathroom basin.",
  32: "A man lies on a short blue board while a small wave carries him toward the beach.",
  33: "A man runs at a steady pace along the water's edge on a beach.",
  35: "Players hit a ball over a raised net on a sandy beach court.",
  38: "A large group of birds gathers above and around a wetland pond.",
  39: "Men at a birthday table perform into a microphone beside a cake.",
  42: "A soft rectangular head cushion rests beside bedding inside an open tent.",
  43: "A camper holds a small reflective square toward the sunlight beside a tent.",
  44: "A worker sprays clean water over a car at a washing bay.",
  45: "A worker polishes a blue car with a powered pad.",
  46: "A worker uses a suction hose to clean the inside of a parked car.",
  50: "An adult helps a child choose a book beside shelves in a reading area.",
  53: "A narrow metal tube on an espresso machine extends into a steaming metal jug.",
  61: "A furry golden costume headpiece surrounds an artificial animal face on a shop display.",
  63: "Several men work together around papers spread across a shared office table.",
  65: "A seated man rests with his eyes closed and his head on his folded arm.",
  66: "A man sits on a bed while pulling on striped sleepwear trousers.",
  73: "A large framed dental illustration hangs on a treatment-room wall.",
  92: "A man holds up a large piece of fabric that falls in loose folds.",
  95: "A man presses his lower lip between his teeth while looking to one side.",
  97: "Clusters of small blue-purple berries grow on bushes in rows.",
  102: "A child holds a large fluffy blue sweet on a stick at a fair.",
  103: "A man holds a cone topped with scoops of a cold dessert at a festival.",
  107: "Blue disposable hand coverings lie on a medical tray and hang from a dispenser.",
  116: "Pink flowers with densely ruffled petals grow together in a garden bed.",
  117: "A long-handled tool with several curved metal prongs leans beside a garden bench.",
  118: "A neatly clipped row of dense green bushes follows the edge of a garden path.",
  119: "A small pointed metal planting blade with a short handle rests in soil.",
  124: "A man skips over a cord passing beneath his feet in a gym.",
  125: "A man raises his chin toward an overhead bar while hanging from both hands.",
  126: "A man runs on a moving belt with a console and handrails in a gym.",
  127: "A man lifts a long metal bar with large round weights on both ends.",
  128: "A standing man keeps his hands near the weighted bar being lifted by a man on a bench.",
  132: "A striped red, white and blue cylinder is mounted outside a haircutting shop.",
  133: "A black hair dryer has a wide round attachment with projecting prongs.",
  134: "Colorful hollow curling cylinders fill a clear jar on a salon counter.",
  135: "A haircut has shaved sides and a tall upright strip of hair along the center.",
  136: "An artificial hairpiece rests on a stand on a salon counter.",
  137: "A man applies color to a canvas with a brush held in his hand.",
  140: "People eat at tables in a large hospital dining area.",
  141: "Medical staff attend babies in clear bassinets in a hospital room.",
  144: "A masked medical professional works with an assistant at an operating table.",
  149: "The backs of two lower legs show the rounded muscles below the knees and above the ankles.",
  150: "A seated man bows a large wooden string instrument held upright between his knees.",
  165: "An open large reference book displays geographical maps on a library table.",
  169: "A tall rectangular audio unit with circular drivers stands beside a living-room cabinet.",
  170: "Several pairs of footwear sit on open wooden shelves near a sofa.",
  177: "A balance with two suspended pans stands on a workbench.",
  178: "A white pleated cartridge is exposed inside a car's open engine compartment.",
  179: "A small video-recording device with a large round lens sits on a meeting table.",
  180: "A printed information sheet lies beside a pen on a meeting table.",
  181: "Two men greet each other with a handshake beside moving boxes in a residential courtyard.",
  182: "A seated man bows a large wooden string instrument held upright between his knees.",
  195: "A grassy rise slopes upward behind people walking through a park.",
  196: "A small wooden shelter has a circular entrance and bedding protruding from its opening.",
  197: "Long pet leads with loops and clips hang from a shop rack.",
  200: "Plain pump bottles stand in a pet-care display with grooming supplies.",
  201: "Soft round white cotton pieces sit beside a glass jar on a pharmacy counter.",
  202: "A blister pack of round amber throat sweets sits on a pharmacy shelf.",
  203: "A single telescoping support pole with a mounting head stands upright on a studio floor.",
  204: "A large framed photographic reproduction hangs above a studio table.",
  206: "A man's long hair is gathered and tied into one bunch behind his head.",
  211: "Rectangular wrapped packages sit on sorting tables in a postal workplace.",
  212: "A man hands a wrapped package across a postal service counter.",
  230: "A small wheeled machine sits inside the white boundary of a circular competition ring.",
  239: "A living room is lit orange on one side and blue on the other.",
  242: "A therapist presses both hands against a man's uncovered back while the rest of his body is draped.",
  243: "A therapist applies a skin treatment to a man's face while he lies on a covered treatment bed.",
  248: "An astronaut holds an open bound volume and reads inside a spacecraft.",
  250: "A swimmer adjusts a close-fitting blue head covering beside an indoor pool.",
  260: "A shopper opens a glass freezer door in a supermarket aisle.",
  262: "Two small interlocking metal fasteners join the edges of a folded garment.",
  265: "A flexible yellow measuring strip marked with numbers lies across a tailor's workbench.",
  267: "Round red and black counters sit on alternating squares of a wooden game board.",
  268: "Colorful wooden building pieces form a small construction on a playroom table.",
  269: "Small interlocking picture pieces surround a partly assembled map on a table.",
  270: "Large scenic display panels stand behind a desk on a television set.",
  273: "Shelves of boxed and bottled medicines line a veterinary dispensing area.",
  274: "A staff member greets a customer across a veterinary clinic's front counter.",
  278: "A river winds through a low area between high mountain slopes.",
  299: "A yellow outdoor telephone box with a handset is mounted beside a woodland path.",
  326: "A mattress with a headboard, sheets and pillows stands in a quiet bedroom.",
  329: "Large hard animal chew pieces lie together in a pet-shop display tray.",
  331: "Triangular patterned neck cloths hang together on a pet-shop display.",
  333: "Small decorative ribbon knots with paired loops hang from a pet-shop display.",
  336: "A wire enclosure contains a small shelter, bedding and an exercise wheel.",
  337: "A padded oval resting cushion with raised sides sits in a pet-shop display.",
  338: "A glass enclosure contains soil, plants and branches beneath a light.",
  339: "A round glass container filled with water holds an orange fish.",
  340: "A row of individual animal enclosures has metal mesh doors and bowls.",
  341: "Small long-eared animals sit in a two-level wooden enclosure with mesh doors.",
  344: "Small tightly wound rolls of blue, green and black waste bags stand in a wire shop basket.",
  346: "A cash-handling machine with keys and a drawer sits beside a payment terminal.",
  347: "Rectangular glass containers hold water, aquatic plants and small fish on display racks.",
  348: "A yellow card showing an amount of money hangs from the edge of a shop shelf.",
  349: "A red open carrying container with two handles sits in a shop aisle.",
  350: "A large printed animal-care notice hangs on a pet-shop wall.",
  351: "Rows of colorful pet playthings hang from a tall display stand.",
  357: "Blue disposable hand coverings lie on a dental tray beside treatment tools.",
  358: "A blue pleated protective face covering lies on a dental tray.",
  10: "An airplane touches down on the runway with wheels contacting the tarmac.",
  13: "A museum professional examines and catalog-checks an artwork on display.",
  26: "A short, chin-length haircut with straight even ends.",
  28: "Sections of lighter-toned strands woven throughout dark hair.",
  29: "A precise, sharply cut hairline edge along the temples and forehead.",
  34: "A person balances on a board riding across an ocean wave.",
  40: "A person with closed eyes leans toward glowing candles on a cake.",
  41: "The middle body segment of a winged insect between the head and abdomen.",
  58: "A rack-mounted electronic unit with multiple cable sockets and glowing activity indicators.",
  67: "A clean ceramic tub filled with warm soapy water and bath items nearby.",
  72: "A printed reminder card showing date and time fields resting on a reception desk.",
  74: "A thin flexible clear cosmetic film being placed across front teeth.",
  78: "An overhead protective shelter covering vehicle charging bays outdoors.",
  93: "A sheer, lightweight woven textile with an open airy weave.",
  94: "A durable synthetic fabric displayed in folded bolts on a cutting table.",
  96: "A single clear drop of moisture descending down a person's cheek.",
  104: "A yellow high-pressure cylinder with regulator valves used by emergency crews.",
  105: "A handheld heat-detecting display device used to view heat signatures through smoke.",
  111: "A patch of red, irritated skin showing small bumps on an arm.",
  113: "The muscular pink organ inside the mouth used for tasting and articulation.",
  120: "An aerial view of a circular road junction where traffic flows around a central island.",
  123: "Thin translucent strands made from milled grains bundled in a bowl.",
  130: "An athlete does gentle stretches on an exercise mat after an intense workout session.",
  152: "The central anatomical division of an insect between its head and abdomen.",
  153: "A hardened protective pupa shell suspended from a plant twig.",
  176: "A solid grey slab of poured building composite showing fine aggregate texture.",
  188: "A dark fluid paste used in printing machines and fountain pens.",
  192: "A large precision-ground reflective optical glass surface inside a telescope mount.",
  199: "A tiny glass-encapsulated RFID identification capsule held beside an electronic reader.",
  205: "Small light-brown pigmented spots distributed across the bridge of a person's nose.",
  207: "A detailed list of food ingredients and cooking steps written on paper.",
  208: "Wide white parallel stripes painted across asphalt marking a pedestrian path.",
  209: "A formal booking portrait taken against a marked vertical height grid.",
  213: "A stamped postal envelope bearing official tracking barcodes and signature confirmation.",
  215: "A delicate white vitrified ceramic cup with a glass-like finish.",
  216: "A heavy, durable clay bowl with a natural earthy glaze fired at high temperature.",
  220: "A compact battery-powered unit with dual microphone capsules for field audio.",
  235: "Bright daylight filling a cloudless sky over open hills.",
  236: "A two-dimensional geometric shape with five straight sides of equal length.",
  237: "A three-dimensional solid form composed of four equilateral triangular faces.",
  244: "A cedar-lined room with wooden benches and volcanic rocks on an electric heater.",
  245: "A tiled chamber with vapor vents generating dense warm moisture.",
  246: "A textured scrub paste applied to skin to slough away dull cells.",
  249: "A sealed hygiene container equipped with suction tube designed for zero-gravity washing.",
  256: "A reinforced internal vessel engineered to flood with seawater or blow dry with air.",
  257: "A military console with transceivers, channel selectors and frequency displays.",
  261: "A person applies force toward their body to open an entrance handle.",
  264: "A roll of resilient synthetic cloth on a dressmaker's cutting board.",
  272: "A tall metal lattice mast fitted with antennae broadcasting radio signals.",
  275: "A naturally faceted mineral specimen with flat reflective planes and sharp edges.",
  277: "A geological formation of translucent sparkling mineral points emerging from rock.",
  284: "Clean empty glass vessels moving along a conveyor to be filled with beverage.",
  288: "A heavy cylindrical apparatus squeezing grape skins down to extract remaining juice.",
  378: "A fenced, secure outdoor habitat designed for captive wild animals.",
};

const holds = new Map();
const hold = (ids, reason) => ids.forEach((id) => holds.set(id, reason));
hold([1], "Presentation cover, not lesson artwork.");
hold([5], "32 × 32 black placeholder; preserved locally and excluded from upload.");
hold([18], "Brushes and painting materials dominate; a drawing marker is not clear.");
hold([20], "Topped flatbreads do not clearly distinguish the intended pita variety.");
hold([27], "Shows coloring a book rather than coloring hair.");
hold([36], "Bicycle workshop scene does not isolate the ratchet mechanism.");
hold([54,55,56,57], "Generic computers or network racks do not distinguish this software operation.");
hold([81,82,83,84,85,86,87,88,89,90,91,148,296,316,317,318,319,320,321,322,323,324,352,353,354,355,356,371,372], "Anatomical, diagnostic or dental subject needs specialist review; equipment or cropped labels cannot establish the target structure.");
hold([98], "Shows milking cows, while the current definition describes a milk-processing site.");
hold([99], "Garment seams do not clearly isolate a triangular shaping fold at phone size.");
hold([108,109,110], "Medical state or thermal function is not visually established by this generic treatment scene.");
hold([151], "Shows a butterfly, not a transformation sequence.");
hold([163], "Stained bench does not establish the laboratory dye and microscopy sense.");
hold([189,190,258,259,327], "No unambiguous ordinal arrangement or verified exact count for the intended number.");
hold([198], "Display mixes long leads, straps and loops; a neck band is not isolated clearly enough.");
hold([217,218,219], "Scenery does not establish a specific relation between two identifiable objects.");
hold([234,279,297], "A season or landscape cannot establish an equinox or a prolonged heat wave.");
hold([247], "Rocket assembly building does not show a star.");
hold([251,252,253,254], "Literal scenery or a horse does not establish the intended startup-finance sense.");
hold([276], "Shows exposed flowing lava; the intended magma is beneath the surface.");
hold([280], "Lightning photograph does not demonstrate the sound of thunder.");
hold([294], "Alternate retained; the clearer unbranded pet-care bottles in pet-shop-6--shampoo.png were selected.");
hold([295], "Crane hook conflicts with the lesson's small fishing hook tied to line.");
hold([300], "Workshop conversation does not isolate the intended turning action.");
hold([301], "Shows shoes and trouser legs rather than both bare feet.");
hold([302], "Drill bits conflict with the intended small-piece sense of bit.");
hold([303], "Workshop portrait does not isolate both eyes at phone size.");
hold([304], "No Moon or sequence of lunar phases.");
hold([305], "Upright display pin and lesson text do not meet the clear sewing-pin brief.");
hold([306,307,363], "Interaction alone does not distinguish the intended mistake, forgiveness or gratitude from adjacent meanings.");
hold([308,309,310,311,312,313,314,315,266,231,232], "Composition or people do not meet the supplied adult-focused image brief and established modesty policy.");
hold([325], "Workshop props do not isolate an optical computer disc.");
hold([328], "Anatomical model does not provide the requested clear external-nose reference.");
hold([330,334], "Garment shape does not clearly establish pet clothing rather than human clothing.");
hold([332], "Counter service bell conflicts with the intended small pet-collar bell.");
hold([335,345], "Prominent target-related wording requires a separate reading/reference-only use; not selected for vocabulary recognition.");
hold([342], "Packaged loops do not distinguish flea treatment from ordinary collars.");
hold([343], "Scattered rubbish conflicts with the intended pet-toilet substrate.");
hold([359,360,361,362], "Graduation scene does not teach academic major, minor, grade average or credit hours.");
hold([364,365,366,367], "Workshop objects do not establish the intended flight axis or aviation authority; roll shows tape.");
hold([368,369], "Room lighting does not establish the intended smart-bulb color-temperature comparison.");
hold([370], "3D printing scene does not establish the intended casting process.");
hold([373,374,375,376], "Clock hands do not match the exact reviewed lesson times; author precise clocks before linking.");
hold([377], "Messy art materials do not show the two-piece silicone casting mold required by the sentence.");

const runtime = {}, decisions = [];
for (const original of intake.rows) {
  const row = candidates.intake.find((r) => r.sourceSha256 === original.sourceSha256 && r.name === original.name);
  if (!row) throw Error("Changed candidate review");
  const description = descriptions[row.index];
  let bindings = [];
  if (description) {
    for (const context of row.candidates) {
      let sourcePath;
      if (context.track === "core") {
        const word = vocabulary[context.unitId]?.find((w) => w.id === context.wordId);
        if (!word) throw Error("Stale vocabulary identity: " + row.name);
        sourcePath = word.img.replace(/^\.?\//, "");
      } else if (row.index === 326 && context.kind === "active-target-image") {
        sourcePath = context.imagePath;
      } else throw Error("Unreviewed binding kind");
      if (runtime[sourcePath] && runtime[sourcePath].imagePath !== row.key) throw Error("Conflicting display choice");
      const receipt = publication.receipts.find((r) => r.key === row.key);
      if (receipt?.sha256 !== row.sha256 || receipt.bytes !== row.bytes || !receipt.publicVerified || !receipt.corsVerified)
        throw Error("Missing publication evidence");
      runtime[sourcePath] = { imagePath: row.key, description };
      bindings.push({ track: context.track, unitId: context.unitId, lessonId: context.lessonId, wordId: context.wordId,
        kind: context.kind, text: context.text, sourcePath, previousUrl: context.resolvedUrl });
    }
  }
  const linked = bindings.length > 0;
  decisions.push({ name: row.name, sourceSha256: row.sourceSha256, sourceBytes: row.sourceBytes, encodedSha256: row.sha256,
    bytes: row.bytes, width: row.width, height: row.height, key: row.index === 5 ? null : row.key,
    status: linked ? "linked-vocabulary-reference" : row.index === 5 ? "excluded-placeholder" : "uploaded-unassigned",
    reason: linked ? "Screened visible subject and intended vocabulary sense; retain exact source identity and full image frame."
      : holds.get(row.index) ?? (description ? "Visible subject is usable, but no exact current unit/word identity matched; do not guess a mapping."
        : "Hold for refinement or contextual review: the visible scene does not clearly distinguish the intended term at phone size. It remains available as an unassigned candidate."),
    description: linked ? description : null, bindings,
    evidence: { sheet: `output/image-delivery-2026-11-04/sheets/review-${Math.floor((row.index - 1) / 20) + 1}.png`,
      reviewDate: "2026-11-04", specialistApproval: false } });
}
await fs.writeFile("src/app/generated/reviewedImageDelivery.json", JSON.stringify(runtime, null, 2) + "\n");
await fs.writeFile("docs/media/IMAGE_DELIVERY_REVIEW_2026-11-04.json", JSON.stringify({ schemaVersion: 1,
  scope: "User-authorized image delivery and vocabulary display choices; no sentence/story remapping or specialist anatomical approval.",
  intakeSha256: sha(intakeBytes), reviewedFiles: decisions.length, uploadedFiles: publication.verifiedFiles,
  linkedImages: decisions.filter((r)=>r.bindings.length).length, displayChoices: Object.keys(runtime).length, decisions }, null, 2) + "\n");
console.log(JSON.stringify({ linkedImages: decisions.filter((r)=>r.bindings.length).length, displayChoices: Object.keys(runtime).length,
  unassigned: decisions.filter((r)=>r.status === "uploaded-unassigned").length, excluded: 1 }));
