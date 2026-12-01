package com.example.catalog

data class StoryTemplate(
    val id: String,
    val title: String,
    val genre: String,
    val language: String, // "en", "ar", "fr"
    val synopsis: String,
    val mode: String, // "story" or "dialogue"
    val backgroundTrack: String,
    val tags: List<String>,
    val rawScript: String
)

object StoryBiblioCatalog {
    val TEMPLATES: List<StoryTemplate> = listOf(
        // 1. Epic Myth & Legend (English)
        StoryTemplate(
            id = "biblio_en_titan",
            title = "The Last Titan's Awakening",
            genre = "Mythic Fantasy",
            language = "en",
            synopsis = "Beneath the obsidian mountains of Valdor, an ancient guardian awakens to find the stars falling from the heavens.",
            mode = "story",
            backgroundTrack = "epic_tension.wav",
            tags = listOf("Fantasy", "Epic", "Adventure", "Myth"),
            rawScript = """
Beneath the obsidian peaks of Mount Valdor, the earth held its breath for ten thousand winters.
A deep tremor shook the ancient basalt pillars, shattering crystalline ice frozen since the First Age.
From the molten heart of the cavern, the colossal Titan slowly opened eyes of burnished amber gold.
"The constellations have fractured," his voice rumbled like stone grinders, echoing across the hollow abyss.
He raised a fist forged of dark iron and molten obsidian, pointing toward the crimson night sky.
The celestial mantle was collapsing, raining emerald comets across the dying northern valleys.
"If the gods will not hold the sky," the Titan whispered through the rising dust, "then the earth will rise to meet it."
With a thunderous stride that cracked the continental shelf, the Last Titan marched into the storm.
            """.trimIndent()
        ),

        // 2. Cyberpunk / Sci-Fi Mystery (English Dialogue)
        StoryTemplate(
            id = "biblio_en_neon_conspiracy",
            title = "Neon Shadows: Sector 9",
            genre = "Sci-Fi Noir",
            language = "en",
            synopsis = "Two rogue operatives uncover an encrypted memory shard in the perpetual rain of Neo-Kyoto.",
            mode = "dialogue",
            backgroundTrack = "tomb_drone.wav",
            tags = listOf("Sci-Fi", "Noir", "Thriller", "Dialogue"),
            rawScript = """
DETECTIVE VEX: Drop the datapad, Jax. The Sector Enforcers have locked down every transit tube within three clicks.
JAX: Look at the decryption stream, Vex! This isn't just illegal biotech... it's a personality override for the entire council.
DETECTIVE VEX: We were hired to extract the core, not interrogate its conscience. Put it in the containment briefcase.
JAX: You don't get it, do you? Your signature is on the clearance manifest. They designed this to frame you.
DETECTIVE VEX: What are you saying? Let me see the cryptographic header.
JAX: See for yourself. Project Chimera wasn't launched by the syndicate. It was authorized from within our own precinct.
DETECTIVE VEX: Sweet mother of wire... The Chief sold us out before we even breached the perimeter.
JAX: Then we stop running from the shadows. We burn the mainframe to the ground.
            """.trimIndent()
        ),

        // 3. Arabic Epic History & Wisdom (العربية - قصة تاريخية ملحمية)
        StoryTemplate(
            id = "biblio_ar_desert_guardian",
            title = "حارس رمال الأندلس المفقودة",
            genre = "تاريخي ملحمي",
            language = "ar",
            synopsis = "في صحراء الأسرار العتيقة، يحرس الفارس طارق مخطوطة النور التي حفظت حكمة القرون الضائعة.",
            mode = "story",
            backgroundTrack = "desert_mystery.wav",
            tags = listOf("تاريخي", "ملحمي", "حكمة", "عربي"),
            rawScript = """
تحت سماء الصحراء المرصعة بالشهب والنجوم، وقف الفارس طارق وحيداً يراقب امتداد الكثبان الذهبية.
كانت الرياح تعزف لحناً عتيقاً يحمل صدى قرون مضت من العز والفروسية والصبر.
في جعبته الجلدية العتيقة، استقرت مخطوطة النور التي دونها حكماء قرطبة قبل سقوط الأسوار.
"لن تموت الحكمة ما دام في الصدور قلب ينبض بالشجاعة واليقين،" تمتم بصوت واثق هادئ.
اشتعلت شرارة في الأفق البعيد، معلنة قدوم الفرسان الباحثين عن سر المدينة الضائعة.
امتطى صهوته الأصيلة، ورفع سيفه الدمشقي الموشى بالذهب، متجهاً نحو بوابة الأبدية.
            """.trimIndent()
        ),

        // 4. Arabic High Drama Dialogue (العربية - حوار تشويقي)
        StoryTemplate(
            id = "biblio_ar_palace_intrigue",
            title = "مؤامرة في القلعة العتيقة",
            genre = "تشويق ودراما",
            language = "ar",
            synopsis = "مواجهة حاسمة في بهو القصر بين القائد والوزير لكشف خيانة هزت أركان المملكة.",
            mode = "dialogue",
            backgroundTrack = "epic_tension.wav",
            tags = listOf("دراما", "صراع", "حوار", "تشويق"),
            rawScript = """
القائد منصور: كفى مراوغة يا معالي الوزير! بوابات الحصن الشمالي فُتحت بخاتمك الخاص قبل بزوغ الفجر.
الوزير برهان: تمهل يا منصور، لا تجعل الغضب يعمي بصيرتك عن المكيدة الكبرى التي تحاك في الظلام.
القائد منصور: الجند وجدوا رسالتك المشفرة مع جاسوس الأعداء عند مضيق الوادي. هل تنكر خط يدك؟
الوزير برهان: تلك الرسالة كانت طعماً محكماً لاستدراج أسطولهم إلى المصيدة المائية خلف التلال!
القائد منصور: إن كنت صادقاً، فأين الحرس الملكي؟ ولماذا خلت الأبراج من الرماة؟
الوزير برهان: لأن المعركة الحقيقية لم تكن في الخارج يا صديقي... بل هنا، في هذا البهو بالذات!
القائد منصور: ماذا تعني؟ ألم يكن المتمردون يتبعون جيش الشمال؟
الوزير برهان: انظر خلفك يا منصور... قبل أن تسل سيفك بوجه الشخص الخطأ!
            """.trimIndent()
        ),

        // 5. French Romantic & Melancholic Drama (Français - Drame Romantique)
        StoryTemplate(
            id = "biblio_fr_vagues_eternelles",
            title = "Les Échos de la Falaise Blanche",
            genre = "Drame Romantique",
            language = "fr",
            synopsis = "Au bord des falaises d'Étretat, une lettre oubliée refait surface au rythme des vagues d'automne.",
            mode = "story",
            backgroundTrack = "recuerdos_guitar.ogg",
            tags = listOf("Drame", "Poésie", "Romance", "Français"),
            rawScript = """
Le vent du large portait l'odeur du sel marin et le murmure mélancolique des vagues d'octobre.
Sur le banc de pierre sculpté face à la Manche, Julien tenait entre ses mains tremblantes une enveloppe jaunie.
C'était l'écriture d'Éléonore, fine et élégante, préservée des ravages du temps comme un secret sacré.
"Si tu lis ces lignes," disait la première phrase, "c'est que l'océan a enfin rendu justice à nos promesses."
Une mouette solitaire traversa le ciel embrumé, saluant le souvenir d'un amour plus vaste que l'horizon.
Il referma doucement la lettre, un sourire paisible dissipant les ombres de son regard.
Car certaines histoires ne s'éteignent jamais, elles deviennent simplement la musique du vent.
            """.trimIndent()
        ),

        // 6. Classical Fairy Tale & Whimsy (English Fairy Tale)
        StoryTemplate(
            id = "biblio_en_clockwork_dragon",
            title = "The Clockwork Dragonfly",
            genre = "Fairy Tale",
            language = "en",
            synopsis = "A young apprentice clockmaker discovers an enchanted copper dragonfly capable of turning back lost seconds.",
            mode = "story",
            backgroundTrack = "beethoven_fur_elise.ogg",
            tags = listOf("Fairy Tale", "Magic", "Steampunk", "Whimsical"),
            rawScript = """
High in the dusty attic of Master Archibald's horology shop, gears ticked in rhythmic harmony.
Inside a velvet-lined rosewood box, Penelope discovered a creature no larger than a hazelnut.
It had filigree copper wings and tiny emerald eyes that sparkled with living curiosity.
When she turned the miniature brass key upon its spine, the dragonfly took flight with a soft chime.
With every beat of its wings, ripples of silver light expanded across the quiet room.
Penelope watched in astonishment as a shattered teacup on the workbench reassembled itself piece by piece.
The little clockwork marvel didn't just tell time... it could weave lost moments back into reality.
            """.trimIndent()
        )
    )

    fun getTemplatesForLanguage(lang: String): List<StoryTemplate> {
        return TEMPLATES.filter { it.language == lang }
    }
}
