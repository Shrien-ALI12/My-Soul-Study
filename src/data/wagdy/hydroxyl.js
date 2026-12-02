import { buildStudyPack } from './buildStudyPack.js';

export const hydroxylPack = buildStudyPack({
  fileId: '1Q6Zz16tVt0TMKbn1O4ExYToHsD2SD3or', fileName: 'quantitative oh .pdf', title: 'التقدير الكمي لمجموعة OH — فوجل', pageCount: 6,
  sections: [
    {
      title: 'كاشف الأستلة | Acetylation reagent', pages: '1',
      ar: 'كاشف الأستلة هو حجم أنهيدريد أسيتيك إلى ثلاثة أحجام بيريدين جاف، ويحضر عند الاستخدام ويحفظ جافاً محمياً بأنبوبة soda-lime. الرطوبة تحلل الأنهيدريد قبل تفاعله مع العينة. يتفاعل ROH إلى إستر وحمض؛ أما الأنهيدريد في البلانك فيعطي بعد التحلل حمضين. لذلك ينقص الحمض النهائي بمكافئ لكل OH. يستخدم قلوي كحولي 0.5N ودليل مختلط من جزء cresol red إلى ثلاثة أجزاء thymol blue، وكلاهما محلول مائي0.1% معادل، قرب pH9.8. يصف المرجع تخفيف قلوي مشبع نحو18N بكحول خالٍ من الألدهيد؛ الميثانول أفضل ثباتاً للتخزين. التقييس يكون بـKHP أو حمض كبريتيك قياسي0.5N مع الدليل المختلط.',
      en: 'Fresh reagent contains acetic anhydride and dry pyridine in a1:3 volume ratio and is protected from moisture. Acetylation gives ester and one acid; blank hydrolysis gives two acids per anhydride. Each reacted OH lowers final acid by one equivalent. The mixed indicator combines one part neutralised0.1% cresol red with three parts neutralised0.1% thymol blue. The0.5N alcoholic alkali uses aldehyde-free alcohol; methanol improves storage stability. Standardise with potassium hydrogen phthalate or standard sulfuric acid using the mixed indicator.',
      example: 'ROH + (CH3CO)2O → ROCOCH3 + CH3COOH. ثم / then: (CH3CO)2O + H2O → 2CH3COOH.',
      pitfall: 'تكوين حمض أثناء الأسيلة لا يجعل العينة أعلى من البلانك؛ قارني مصير نفس كمية الأنهيدريد. / Compare the full balance.',
      cards: [['نسبة كاشف الأستلة؟', 'Acetic anhydride:pyridine = 1:3 by volume.'], ['الدليل والقلوي؟', 'Cresol red:thymol blue = 1:3؛ alcoholic alkali 0.5N؛ endpoint near pH 9.8.']],
      mcqs: [
        ['نسبة أنهيدريد:بيريدين؟', 'What is the reagent volume ratio?', ['1:3', '3:1', '1:1', '1:10'], 0, 'حجم أنهيدريد وثلاثة أحجام بيريدين.', 'The specified ratio is one to three.'],
        ['لماذا تمنع الرطوبة؟', 'Why exclude moisture?', ['تحلل الأنهيدريد / Hydrolysis', 'توليد N2 / Generate N2', 'ترسيب AgI / Precipitate AgI', 'تكوين TMS / Form TMS'], 0, 'الماء يستهلك الكاشف قبل الأسيلة.', 'Water consumes reagent before acetylation.'],
        ['البلانك هو:', 'What is the blank?', ['نفس الكواشف دون عينة / Reagents without sample', 'ماء فقط / Water only', 'ضعف العينة / Double sample', 'إستر نقي / Pure ester'], 0, 'يلزم تطابق شروط الكواشف.', 'Reagent conditions must match.'],
        ['تركيز القلوي المذكور؟', 'What alkali concentration is listed?', ['0.5N', '0.04N', '0.02N', '5N'], 0, 'القلوي الكحولي المستخدم 0.5N.', 'The listed alcoholic alkali is 0.5 N.'],
        ['نهاية الدليل قرب:', 'The endpoint is near:', ['pH 2', 'pH 7', 'pH 9.8', 'pH 14'], 2, 'الدليل المختلط مناسب للنهاية قرب 9.8.', 'The mixed indicator is used near pH 9.8.']
      ],
      essays: [
        { ar: 'اشرح تركيب الكاشف وسبب جفافه ودور البلانك.', en: 'Explain reagent composition, dryness and blank function.', points: ['نسبة 1:3', 'بيريدين جاف', 'تحلل الرطوبة للكاشف', 'الأسيلة تعطي إسترًا وحمضًا', 'البلانك يعطي حمضين من الأنهيدريد'], answerAr: 'الكاشف طازج وجاف حتى لا يستهلكه الماء. مقارنة ناتج الأسيلة بناتج التحلل الكامل في البلانك تجعل فرق الحمض مكافئاً لكمية OH.', answerEn: 'Fresh dry reagent avoids premature hydrolysis. Comparing acetylation with complete blank hydrolysis makes the acid difference equivalent to reacted OH.' },
        { ar: 'لماذا تكون معايرة البلانك أكبر رغم إنتاج الأسيلة حمضاً؟', en: 'Why is the blank titre larger although acetylation produces acid?', points: ['نفس كمية الأنهيدريد', 'البلانك يعطي حمضين', 'الجزء المتفاعل يعطي إسترًا وحمضًا', 'الفائض يتحلل في الحالتين', 'فرق مكافئ واحد لكل OH'], answerAr: 'كل مول أنهيدريد مستهلك بالأسيلة يعطي حمضاً واحداً بدلاً من حمضين في البلانك؛ لذا تحتاج العينة قاعدة أقل بمكافئ لكل OH.', answerEn: 'Each acetylated anhydride yields one acid instead of the two formed in the blank. The sample consequently requires one less base equivalent per OH.' }
      ]
    },
    {
      title: 'خطوات الأسيلة | Procedure and endpoint', pages: '1–2',
      ar: 'تختار عينة تحتوي1–2.5 مللي مكافئ OH في دورق يود250mL ويضاف3.00mL كاشف، مع ترطيب السدادة بالبيريدين ووضعها دون إحكام شديد. تسخن45دقيقة على حمام بخاري، ثم يضاف5–6mL ماء لغسل الجدران والسدادة وتسخن دقيقتين لتحليل الفائض. تبرد وتغسل بـ5–10mL بيوتانول ثم تعاير بالقلوي الكحولي إلى الرمادي. يمر البلانك بنفس التسلسل. للعينات شديدة اللون تستخدم نهاية جهدية قربpH9.8؛ يذكر المرجع منطقة انحدار9.2–10.3 وأقطاب زجاج وكالوميل. الرسومان يوضحان دورق اليود ودورقاً معدلاً لإدخال الأقطاب.',
      en: 'Use1–2.5 milliequivalents OH in a250mL iodine flask with3.00mL reagent and a loosely seated pyridine-moistened stopper. Heat45min on a steam bath, add5–6mL water and heat2min to hydrolyse excess reagent. Cool, rinse with5–10mL n-butanol and titrate to grey. Process the blank identically. The coloured-sample potentiometric finish uses the region aroundpH9.8; the handout describes glass/calomel electrodes and a modified electrode flask.',
      example: 'Acetylation 45min → water → hydrolysis 2min → cooling/rinsing → titration. الماء مطلوب بعد التفاعل لا قبله / water belongs after acetylation.',
      pitfall: 'البلانك لا يصحح تفاعل عينة لم يكتمل. / A blank cannot compensate for incomplete analyte reaction.',
      cards: [['لماذا الماء بعد الأسيلة؟', 'Hydrolyse unused anhydride before acid titration.'], ['عينة شديدة اللون؟', 'Potentiometric endpoint near pH 9.8.']],
      mcqs: [
        ['زمن الأسيلة؟', 'What is the acetylation time?', ['45min', '2min', '24h', '5s'], 0, 'هذه مدة التفاعل المحددة.', 'The listed reaction time is 45 minutes.'],
        ['سبب التسخين بعد الماء؟', 'Why heat after water addition?', ['تحليل الفائض / Hydrolyse excess', 'إضافة N / Add N', 'تكوين AgI / Form AgI', 'قياس IR / Measure IR'], 0, 'يلزم تحويل الأنهيدريد المتبقي إلى حمض.', 'Unused anhydride must be converted to acid.'],
        ['حجم الكاشف للعينة والبلانك؟', 'What reagent volume is used in both?', ['3mL', '30mL', '0.3mL', '100mL'], 0, 'نفس 3mL في الحالتين.', 'Both use 3 mL.'],
        ['وظيفة الغسل؟', 'Why rinse?', ['إدخال كل المحتوى في المعايرة / Quantitative transfer', 'زيادة M / Increase M', 'إلغاء OH / Remove OH', 'تكوين N2 / Form N2'], 0, 'فقد الحمض يغير المعايرة.', 'Lost acid changes the titre.'],
        ['إذا حجب لون العينة النهاية نستخدم:', 'If sample colour masks the endpoint, use:', ['نهاية جهدية / Potentiometry', 'تخميناً / Guessing', 'ماء فقط / Water only', 'وزن الورق / Paper mass'], 0, 'الملف يذكر بديلاً جهديّاً.', 'The handout specifies a potentiometric alternative.']
      ],
      essays: [
        { ar: 'رتّب خطوات الأسيلة مع تفسير الماء والغسل.', en: 'Order the acetylation steps and explain water addition and rinsing.', points: ['عينة وكاشف', 'تسخين 45 دقيقة', 'ماء ودقيقتان للتحلل', 'تبريد وغسل', 'معايرة وبلانك مطابق'], answerAr: 'تتم الأسيلة أولاً، ثم يتحلل الفائض، ثم تجمع المحتويات بالغسل وتعاير بعد التبريد. البلانك المطابق يجعل الفرق خاصاً بتفاعل العينة.', answerEn: 'Acetylate, hydrolyse unused reagent, cool and rinse before titration. An identically processed blank provides the reagent baseline.' },
        { ar: 'فسّر أثر الماء المبكر وعدم اكتمال الأسيلة.', en: 'Explain premature water addition and incomplete acetylation.', points: ['الماء يستهلك الأنهيدريد', 'ينافس OH', 'قد تقل الأسيلة', 'ينخفض استهلاك الكاشف بواسطة العينة', 'تنخفض OH المقاسة عند ثبات باقي الشروط'], answerAr: 'الماء المبكر قد يمنع تفاعل بعض OH؛ فيبدو فرق المعايرة أصغر ويكون التقدير أقل من الحقيقي. نلتزم بالترتيب والزمن.', answerEn: 'Premature hydrolysis can leave OH unreacted, reducing the titre difference and underestimating OH. Follow the prescribed sequence and reaction time.' }
      ]
    },
    {
      title: 'حساب %OH وعدد المجموعات | OH calculation', pages: '2',
      ar: '%OH=(Vb−Vs)×N×17.01×100/(1000×W)، حيث الحجم mL وW بالجرام. نحول VN إلى مكافئات بالقسمة على 1000، ثم إلى كتلة OH بضرب 17.01. للمركب النقي ذي الكتلة المولية M: عدد OH=%OH×M/(100×17.01). نسبة OH هي كتلة المجموعة، وتختلف عن نقاء المركب وعن hydroxyl number بوحدة mgKOH/g.',
      en: 'Convert the blank-minus-sample titre to equivalents, then multiply by the OH molar mass 17.01 and divide by sample mass. Use mL and g in the stated equation. For a pure compound, group count=%OH×M/(100×17.01). OH mass percentage is distinct from purity and from hydroxyl number.',
      example: 'Vb25.00−Vs22.10=2.90mL؛ N0.500,W0.1500g →16.44%OH. M104 → about one OH per molecule.',
      pitfall: '16.44%OH لا تعني نقاء 16.44%. / Group mass fraction is not compound purity.',
      cards: [['قانون %OH؟', 'ΔVN×17.01×100/(1000W), mL and g.'], ['عدد OH في المركب النقي؟', '%OH×M/(100×17.01).']],
      mcqs: [
        ['ماذا يمثل 17.01؟', 'What does 17.01 represent?', ['كتلة مول OH / OH molar mass', 'كتلة KOH / KOH mass', 'pH', 'عدد C / C count'], 0, 'هو مجموع كتلتي O وH.', 'It is the molar mass of the OH group.'],
        ['فرق 25.00 و22.10؟', 'What is the titre difference?', ['2.90mL', '47.10mL', '0.29mL', '29mL'], 0, 'البلانك ناقص العينة.', 'Subtract sample from blank.'],
        ['نتيجة المثال؟', 'What is the example result?', ['1.644%', '16.44%', '32.88%', '164.4%'], 1, 'التعويض يعطي 16.44%OH.', 'Substitution gives 16.44% OH.'],
        ['W في هذا القانون؟', 'What unit is used for W?', ['g', 'mg دون تحويل / mg directly', 'mL', 'L'], 0, 'صيغة القانون المكتوبة تتطلب الجرام.', 'The stated expression requires grams.'],
        ['هل %OH تساوي النقاء دائماً؟', 'Does %OH always equal purity?', ['لا / No', 'نعم / Yes', 'فقط للفينول دائماً / Always for phenol', 'فقط للجليكول دائماً / Always for glycol'], 0, 'الأولى نسبة مجموعة والثانية نسبة مركب.', 'They are different mass fractions.']
      ],
      essays: [
        { ar: 'اشتق قانون %OH وحل مثال الملف.', en: 'Derive the OH expression and solve the handout example.', points: ['ΔV2.90mL', 'مكافئات0.00145', 'كتلة OH0.0246645g', 'القسمة على0.1500g', '16.44%'], answerAr: '2.90×0.500/1000=0.00145 مكافئ. نضرب في17.01 ثم نقسم على0.1500 ونضرب100 فنحصل على16.44%.', answerEn: 'The difference gives 0.00145 equivalent and 0.0246645 g OH, or 16.44% in 0.1500 g sample.' },
        { ar: 'احسب عدد OH إذا M104 و%OH16.44، وناقش شرط النقاء.', en: 'Find OH count for M104 and 16.44%OH and discuss the purity assumption.', points: ['كتلة OH لكل مول', '16.44×104/100', 'القسمة على17.01', 'الناتج نحو1', 'الشوائب أو التفاعل الناقص يغيران الاستنتاج'], answerAr: 'الناتج16.44×104/1701≈1.005، أي مجموعة واحدة تقريباً. يفترض الحساب مادة نقية وتفاعلاً كمياً وانتقائياً.', answerEn: 'The result is approximately1.005, consistent with one OH. The inference assumes purity and complete selective reaction.' }
      ]
    },
    {
      title: 'تصحيح الحمض الحر | Free-acid correction', pages: '2',
      ar: 'الحمض الموجود أصلاً يستهلك قاعدة إضافية، فيزيد Vs ويقلل فرق OH. نعاير عينة منفصلة مذابة في5mL بيريدين مع5mL إيثانول متعادل أو بيوتانول والدليل المختلط، ثم نحجم titre إلى كتلة عينة الأسيلة. عند نفس النورمالية يصبح الفرق المصحح Vb−Vs+Va. إذا اختلفت الكتل أو التراكيز نحول إلى مكافئات قبل الجمع. إهمال التصحيح يخفض OH الظاهرية.',
      en: 'Free acid increases sample base titre and reduces the apparent OH difference. Determine it in a separate weighed portion dissolved in5mL pyridine plus5mL neutral alcohol, using the mixed indicator. Scale to the acetylation mass. At matching normality, corrected difference=Vb−Vs+Va; otherwise match equivalents before adding volumes.',
      example: '2.90mL difference +0.50mL acid correction =3.40mL؛ same W0.1500g,N0.500 →19.28%OH.',
      pitfall: 'التصحيح يضاف للفرق، لا يطرح منه. / Add back the free-acid equivalent.',
      cards: [['لماذا الحمض يخفض OH الظاهرية؟', 'It raises Vs and lowers Vb−Vs.'], ['الفرق المصحح؟', 'Vb−Vs+Va, after matching mass and equivalents.']],
      mcqs: [
        ['الحمض الحر يرفع:', 'Free acid raises:', ['Vs', 'M دائماً / Always M', 'عدد C / C count', 'Z'], 0, 'يحتاج قاعدة إضافية.', 'It consumes extra base.'],
        ['الفرق المصحح؟', 'What is the corrected difference?', ['Vb−Vs+Va', 'Vb−Vs−Va', 'Vs−Vb', 'Va فقط / Only'], 0, 'نضيف ما أنقصه الحمض.', 'Add the contribution that reduced the OH difference.'],
        ['2.90+0.50 تساوي:', 'What is 2.90+0.50?', ['3.40mL', '2.40mL', '1.45mL', '5.80mL'], 0, 'هذه قيمة الفرق المصحح.', 'This is the corrected difference.'],
        ['إذا اختلفت كتلة عينة الحمض:', 'If the acid sample mass differs:', ['نحجمها لنفس الكتلة / Scale it', 'نضيف كما هي / Add unchanged', 'نهملها / Ignore it', 'نلغي البلانك / Omit blank'], 0, 'يجب أن يمثل التصحيح نفس كمية العينة.', 'The correction must represent the same sample amount.'],
        ['إهمال الحمض يجعل OH غالباً:', 'Ignoring free acid usually makes OH:', ['أقل / Lower', 'أعلى / Higher', 'ثابتة دائماً / Always same', 'سالبة حتماً / Always negative'], 0, 'ارتفاع Vs يقلل الفرق.', 'A higher sample titre lowers the difference.']
      ],
      essays: [
        { ar: 'فسّر اتجاه تصحيح الحمض الحر.', en: 'Explain the direction of the free-acid correction.', points: ['الحمض يستهلك NaOH', 'يرفع Vs', 'يخفض الفرق', 'قياس منفصل وتحجيم', 'إضافة Va'], answerAr: 'الحمض الحر يضيف Va إلى حجم العينة، لذا نستعيد فرق OH بإضافته إلى Vb−Vs بعد مطابقة الكتلة والمكافئات.', answerEn: 'Free acid adds to sample titre, so add its matched equivalent titre to the observed blank-minus-sample difference.' },
        { ar: 'احسب المثال بعد تصحيح0.50mL وحدد الافتراضات.', en: 'Calculate the example after a0.50mL correction and state assumptions.', points: ['نفس كتلة العينة', 'نفس N', 'فرق3.40mL', 'W0.1500g وN0.500', '19.28%OH'], answerAr: 'عند مطابقة الكتلة والنورمالية نستعمل3.40mL في القانون، فنحصل على19.28% بدلاً من16.44%.', answerEn: 'For matched mass and normality, use3.40mL in the equation, giving19.28% rather than16.44%.' }
      ]
    },
    {
      title: 'Malaprade ونواتج الشطر | Periodate oxidation', pages: '2–3',
      ar: 'تُشطر رابطة بين كربونين مناسبين متجاورين يحملان OH بالبيريودات، وتتكون نواتج كربونيل ويختزل periodate إلى iodate. الجليكول يستهلك مولاً، والجليسرول مولين، والمانيتول خمسة. في السلسلة المفتوحة الموضحة تعطي الأطراف HCHO والوحدات الداخلية HCOOH. القياس يعتمد الوحدات القابلة للشطر وليس عدد OH وحده.',
      en: 'Periodate cleaves suitable adjacent hydroxyl-bearing carbons to carbonyl products and is reduced to iodate. Glycol, glycerol and mannitol consume one, two and five periodates per molecule. Terminal and internal units in the specified open chain give formaldehyde and formic acid respectively. Uptake depends on structure, not total OH alone.',
      example: 'Glycol+H5IO6→2HCHO+HIO3+3H2O. Glycerol+2H5IO6→2HCHO+HCOOH+2HIO3+5H2O. / Keep H5IO6 versus HIO4 consistent when balancing water.',
      pitfall: 'Z للجليسرول2 رغم وجود3OH؛ للمانيتول5 رغم6OH. / Z is periodate uptake.',
      cards: [['Z للجليكول والجليسرول والمانيتول؟', '1,2,5 mol periodate per mol analyte.'], ['HCOOH من الجليسرول والمانيتول؟', '1 and4 mol per mol analyte respectively.']],
      mcqs: [
        ['periodate يتحول إلى:', 'Periodate is reduced to:', ['Iodate', 'Sulfide', 'Ammonia', 'Chloride'], 0, 'اليودات ناتج الاختزال.', 'Iodate is the reduction product.'],
        ['Z للجليسرول؟', 'What is Z for glycerol?', ['1', '2', '3', '5'], 1, 'يستهلك مولين.', 'It consumes two periodates.'],
        ['Z للمانيتول؟', 'What is Z for mannitol?', ['1', '2', '4', '5'], 3, 'يستهلك خمسة مولات.', 'It consumes five periodates.'],
        ['HCOOH من مول جليسرول؟', 'How much formic acid per mole glycerol?', ['0', '1mol', '2mol', '3mol'], 1, 'يتكون مول حمض فورميك.', 'One mole formic acid is formed.'],
        ['استهلاك البيريودات يقيس:', 'Periodate uptake measures:', ['وحدات قابلة للشطر / Cleavable units', 'كل OH بلا شرط / All OH unconditionally', 'عدد N / N count', 'عدد S / S count'], 0, 'التجاور والبنية يحددان التفاعل.', 'Structure and adjacency control the reaction.']
      ],
      essays: [
        { ar: 'قارن الجليكول والجليسرول والمانيتول في الاستهلاك والنواتج.', en: 'Compare glycol, glycerol and mannitol uptake and products.', points: ['شطر وحدات مناسبة', 'glycol يستهلك1', 'glycerol يستهلك2 ويعطي1HCOOH', 'mannitol يستهلك5 ويعطي4HCOOH', 'الأطراف تعطي HCHO'], answerAr: 'تختلف النسب بحسب طول وتركيب سلسلة البوليول:1 و2 و5 بيريودات، ومعها0 و1 و4 مولات حمض فورميك في الأمثلة المحددة.', answerEn: 'The specified polyols consume1,2 and5 periodates and produce0,1 and4 formic acids, with terminal formaldehyde products.' },
        { ar: 'كيف تميزين خليط الجليكول والجليسرول بالحمض والاستهلاك؟', en: 'How can acid and uptake measurements distinguish glycol/glycerol mixtures?', points: ['حمض مصحح a مول', 'الجليسرول a مول', 'استهلاك كلي q مول', 'إسهام الجليسرول2a', 'الجليكول q−2a عند غياب المتداخلات'], answerAr: 'HCOOH يحدد الجليسرول بنسبة1:1. نطرح ضعف مولاته من استهلاك البيريودات الكلي فنحصل على مولات الجليكول، مع تصحيح الخلفية وإتمام التفاعل.', answerEn: 'Corrected formic acid gives glycerol1:1. Subtract twice that amount from total periodate uptake to obtain glycol, assuming complete selective reactions.' }
      ]
    },
    {
      title: 'اليودومترية وعامل2 | Iodometric finish', pages: '3–4',
      ar: 'في وسط KI الحمضي يحرر periodate غير المتفاعل أربعة مولات I2، بينما iodate الناتج يحرر ثلاثة. استهلاك مول periodate ينقص اليود مولاً، وهو يعادل مولين من الثيوسلفات. البلانك أعلى من العينة. يضاف النشا قرب النهاية عند الأصفر الباهت ثم تعاير حتى اختفاء الأزرق. يصف الملف5.5g منH5IO6 إلى500mL، نحو0.05N باعتباره حمضاً أحادي القاعدية؛ هذه ليست نورمالية ثيوسلفات الحساب. يحفظ بزجاج داكن ويقيّس يومياً. الثيوسلفات نحو0.2N من25g خماسي الهيدرات إلى500mL ماء مغلي حديثاً ومبرد، وتقيّس بـKIO3. يذكر نشا1g/100mL مع3g KI بعد التبريد، ومحلولKI المستخدم كما في المرجع.',
      en: 'Acidic iodide gives four I2 per periodate but three per iodate, so each consumed periodate lowers thiosulfate by two moles. Add starch near pale yellow and finish at blue disappearance. The stated5.5g H5IO6/500mL is approximately0.05N as a monobasic acid, not the thiosulfate normality used in the calculation. Store periodate dark and standardise daily. The approximately0.2N thiosulfate is standardised with potassium iodate; the handout also specifies freshly prepared starch/KI reagent.',
      example: 'I2+2S2O3²−→2I−+S4O6²−. n(periodate consumed)=Δn(thiosulfate)/2.',
      pitfall: 'الشرط المطبوع عن خُمس البلانك متعارض مع نسبة4إلى3؛ لا يستخدم كمعيار قبول دون مراجعة الطريقة. / The printed one-fifth criterion is inconsistent.',
      cards: [['لماذا عامل2؟', '4I2−3I2=1I2؛ each I2 needs2thiosulfate.'], ['لماذا النشا قرب النهاية؟', 'Avoid persistent iodine–starch binding at high iodine concentration.']],
      mcqs: [
        ['مول periodate يحرر:', 'One periodate liberates:', ['1I2', '2I2', '3I2', '4I2'], 3, 'هذه ستوكيومترية الوسط المحدد.', 'The specified stoichiometry gives four iodine molecules.'],
        ['مول iodate يحرر:', 'One iodate liberates:', ['1I2', '2I2', '3I2', '4I2'], 2, 'اليودات تعطي ثلاثة.', 'Iodate gives three.'],
        ['مول periodate مستهلك ينقص ثيوسلفات:', 'One consumed periodate lowers thiosulfate by:', ['1mol', '2mol', '3mol', '4mol'], 1, 'فرق مول يود يحتاج مولين ثيوسلفات.', 'The one-iodine difference corresponds to two thiosulfates.'],
        ['متى يضاف النشا؟', 'When is starch added?', ['قرب النهاية / Near endpoint', 'أولاً دائماً / Always first', 'لا يضاف / Never', 'بعد التقرير / After reporting'], 0, 'قرب الأصفر الباهت.', 'Add near the pale-yellow stage.'],
        ['لماذا التقييس اليومي؟', 'Why daily standardisation?', ['تغير القوة المؤكسدة / Oxidant strength changes', 'زيادة M / Increase M', 'تكوين OH / Form OH', 'إضافة S / Add S'], 0, 'الملف يذكر انخفاض القوة.', 'The handout notes declining oxidising strength.']
      ],
      essays: [
        { ar: 'اشتقي عامل2 من معادلتي توليد اليود.', en: 'Derive the factor2 from iodine-generation stoichiometry.', points: ['periodate يعطي4I2', 'iodate يعطي3I2', 'الفرق1I2', 'لكل I2 ثيوسلفات2', 'القسمة على2 لحساب periodate'], answerAr: 'التحول إلى iodate ينقص العائد من4إلى3، والفرق مول يود يعادل مولين ثيوسلفات. لذلك نقسم فرق الثيوسلفات على2.', answerEn: 'The four-to-three iodine change loses one I2, which requires two thiosulfates. Divide the thiosulfate difference by two.' },
        { ar: 'فسّري كبر titre البلانك وسبب إضافة النشا متأخراً.', en: 'Explain the larger blank titre and late starch addition.', points: ['البلانك يحتفظ بالـperiodate', 'يعطي يوداً أكثر', 'العينة تحتوي iodate أكثر', 'النشا يرصد اليود', 'إضافته قرب النهاية تقلل ثبات المعقد'], answerAr: 'البلانك يعطي يوداً أكثر لأن المؤكسد لم يستهلك. النشا يضاف بعد انخفاض اليود حتى يسهل رصد اختفاء اللون دون معقد ثابت بسبب كمية كبيرة.', answerEn: 'The blank retains higher-yield periodate. Add starch after iodine falls to a low concentration so endpoint disappearance is clear without persistent high-iodine binding.' }
      ]
    },
    {
      title: 'النقاء والجزء المسحوب | Purity and aliquot calculation', pages: '4',
      ar: 'النقاء=ΔVN×M×100/(2000WZ). W كتلة العينة في الجزء المحلل بالجرام، M كتلتها المولية، Z استهلاك periodate لكل جزيء، وN نورمالية الثيوسلفات. عامل2000 يجمع1000 لتحويلmL وعامل2 اليودومتري. الجليكول:1.2g إلى250mL وسحب25mL مع50mL بيريودات لمدة30–40دقيقة. يضاف30mL KI20% ثم25mL H2SO4 بتركيز6N، ويعاير بالثيوسلفات ويجرى بلانك. الجليسرول0.9g إلى250mL ونفس الجزء والكاشف لمدة60–80دقيقة؛ المانيتول0.8g لمدة80دقيقة. يذكر الملف جلوكوز1.2g و80دقيقة وطرطريك1.1g و90دقيقة كأمثلة مرتبطة، وليسا كحولين متعددي OH عاديين.',
      en: 'Purity=ΔVNM×100/(2000WZ), where N is thiosulfate normality and W is aliquot sample mass. For glycol,1.2g in250mL gives0.120g in25mL; react with50mL periodate for30–40min, then use the specified KI/acid iodometric finish and blank. Glycerol and mannitol stock masses are0.9g and0.8g with60–80min and80min reaction times. Glucose and tartaric acid are additional related examples, not ordinary polyhydric alcohols.',
      example: 'ΔV19.30mL,N0.200,M62.07,W0.1200g,Z1 →99.83% glycol purity.',
      pitfall: 'لا تستخدمي كتلة المحلول كله إذا كانت المعايرة على عُشره. / Match the signal to aliquot mass.',
      cards: [['قانون النقاء؟', 'ΔVNM×100/(2000WZ), with mL and g.'], ['كتلة25mL من1.2g في250mL؟', '1.2×25/250=0.120g.']],
      mcqs: [
        ['كتلة الجزء25mL؟', 'What is the25mL aliquot mass?', ['0.012g', '0.120g', '1.2g', '12g'], 1, 'الجزء يمثل عُشر الحجم.', 'The aliquot is one tenth of the stock.'],
        ['سبب2000؟', 'Why2000?', ['1000×2', 'عدد OH / OH count', 'كتلة الماء / Water mass', 'حجم الدورق / Flask volume'], 0, 'تحويل الحجم وستوكيومترية الثيوسلفات.', 'Volume conversion and iodometric stoichiometry.'],
        ['Z المانيتول؟', 'What is Z for mannitol?', ['1', '2', '5', '6'], 2, 'خمسة بيريودات لكل مول.', 'Five periodates per molecule.'],
        ['نتيجة المثال؟', 'What is the example purity?', ['9.983%', '49.915%', '99.83%', '199.66%'], 2, 'القانون الكامل يعطي99.83%.', 'The complete equation gives99.83%.'],
        ['إهمال عامل2 يجعل الناتج:', 'Omitting factor2 makes the result:', ['الضعف / Twice as large', 'النصف / Half', 'نفسه / Same', 'صفراً / Zero'], 0, 'يصغر المقام للنصف.', 'The denominator is halved.']
      ],
      essays: [
        { ar: 'احسبي نقاء الجليكول مع شرحW وZ و2000.', en: 'Calculate glycol purity and explain W,Z and2000.', points: ['W0.1200g', 'Z1', 'ΔV19.30 وN0.200', 'M62.07', '99.83% مع عامل2000'], answerAr: '19.30×0.200×62.07×100/(2000×0.1200)=99.83%. W للجزء، وZ للاستهلاك، و2000 لتحويل الحجم ونسبة الثيوسلفات.', answerEn: 'Substitution gives99.83%. W is aliquot sample mass, Z is uptake, and2000 includes volume conversion plus the factor2.' },
        { ar: 'فسّري خطأ استخدام1.2g بدلاً من0.12g.', en: 'Explain the error in using1.2g instead of0.12g.', points: ['تحضير250mL', 'سحب25mL', 'الجزء10% من الكتلة', 'الإشارة تخص0.12g', 'استخدام الكل يخفض النتيجة عشر مرات'], answerAr: 'العينة المقاسة عُشر المحلول. مقام1.2g يكبر عشر مرات ويعطي9.983% بدلاً من99.83%.', answerEn: 'The measured portion represents one tenth of the stock. Using the full mass enlarges the denominator tenfold and yields9.983%.' }
      ]
    },
    {
      title: 'الفينولات وطرق التقدير | Phenolic OH', pages: '5',
      ar: 'OH الفينولية مرتبطة مباشرة بالحلقة العطرية، بخلاف الكحول البنزيلي. يذكر الملف الأسيلة والبرومة والمعايرة غير المائية. تتبع أسيلة الفينولات كاشف الكحولات ومراحل التسخين والتحلل، وغالباً يناسبها phenolphthalein. الأسيلة تقيس OH؛ حساب النقاء بالبرومة أو التعادل يحتاج ستوكيومترية المركب وعدد المواقع أو البروتونات الفعالة.',
      en: 'Phenolic OH is attached directly to an aromatic ring, unlike benzyl alcohol. The listed methods are acetylation, bromination and nonaqueous titration. Phenol acetylation follows the alcohol sequence and often uses phenolphthalein. OH content and compound purity require different interpretation and molecular factors.',
      example: 'ArOH+(CH3CO)2O→ArOCOCH3+CH3COOH. Pure phenol,M94.11: theoretical %OH=17.01/94.11×100≈18.07%.',
      pitfall: 'الرائحة أو اسم المركب لا يحددان عامل البرومة؛ مواقع الاستبدال مهمة. / Bromination stoichiometry is structure-dependent.',
      cards: [['شرط phenolic OH؟', 'OH directly bonded to aromatic carbon.'], ['طرق الفينول الثلاث؟', 'Acetylation,bromination,nonaqueous titration.']],
      mcqs: [
        ['أيها فينول؟', 'Which is a phenol?', ['C6H5OH', 'C6H5CH2OH', 'C2H5OH', 'CH3OCH3'], 0, 'OH متصلة بالحلقة مباشرة.', 'OH is directly attached to the ring.'],
        ['أيها ليس مسار OH هنا؟', 'Which is not an OH method here?', ['Dumas', 'Acetylation', 'Bromination', 'Nonaqueous titration'], 0, 'Dumas للنيتروجين.', 'Dumas determines nitrogen.'],
        ['دليل أسيلة الفينول المناسب غالباً؟', 'Which indicator often suits phenol acetylation?', ['Phenolphthalein', 'Ferric alum', 'TMS', 'Starch فقط / Only'], 0, 'هذا الاختيار في الملف.', 'This is the listed choice.'],
        ['هل benzyl alcohol فينول؟', 'Is benzyl alcohol a phenol?', ['لا / No', 'نعم / Yes', 'كل كحول فينول / Every alcohol', 'كل عطري فينول / Every aromatic'], 0, 'تفصل CH2 بين OH والحلقة.', 'A CH2 separates OH from the ring.'],
        ['الأسيلة تقيس أولاً:', 'Acetylation primarily measures:', ['OH content', 'N2 volume', 'AgI mass', 'Rf'], 0, 'الاستهلاك مرتبط بمجموعات OH.', 'Consumption corresponds to hydroxyl groups.']
      ],
      essays: [
        { ar: 'قارني طرق الفينول الثلاث ومعنى ناتجها الكمي.', en: 'Compare the three phenol methods and their quantitative meaning.', points: ['OH عطرية مباشرة', 'الأسيلة لعدد OH', 'البرومة لاستهلاك Br2', 'التعادل للمكافئات الحمضية', 'النقاء يحتاج عامل المركب وانتقائيته'], answerAr: 'تقيس الطرق خواص مختلفة: OH، ومواقع برومة، وحموضة. التحويل إلى نقاء يحتاج تركيباً وستوكيومترية معلومين وعدم تداخل.', answerEn: 'The methods measure OH groups, bromination sites or acid equivalents. Converting any to purity requires known structure, stoichiometry and selectivity.' },
        { ar: 'احسبي %OH النظرية للفينولM94.11 ومجموعة واحدة.', en: 'Calculate theoretical OH percentage for phenol with M94.11 and oneOH.', points: ['مول OH لكل مول', '17.01g OH', '94.11g مركب', 'القسمة وضرب100', '18.07% تقريباً'], answerAr: '17.01/94.11×100≈18.07%. الباقي كتلة بقية جزيء الفينول، وليس شوائب.', answerEn: '17.01/94.11×100≈18.07%; the remaining mass is the rest of the pure molecule.' }
      ]
    },
    {
      title: 'المذيب والدليل للفينولات | Solvent and indicator selection', pages: '5–6',
      ar: 'الفينول حمض ضعيف وقد لا يعطي نهاية حادة في الماء. المذيب القاعدي المناسب يحسن حموضته الظاهرية. للفينولات الأكثر حموضة ذات مجموعات ساحبة مثلCHO وCOR وCOOR وCONH2 وNO2 في المواضع المؤثرة يذكر فوجل DMF وazo violet؛ للفينول والنافثولات الأضعف ethylenediamine وo-nitroaniline، وn-butylamine بديل قاعدي مذكور. المعاير ميثوكسيد Na أوK في بنزين–ميثانول؛ الفينولات الأضعف تحتاج أقل ميثانول، ويسمحK بنسبة أقل. توجد بدائل مثل sodium aminoethoxide وهيدروكسيد رباعي ألكيل الأمونيوم بشروطها. الأمينات تمتص CO2، والشوائب الحمضية تحتاج بلانك.',
      en: 'Basic nonaqueous media improve weak-phenol endpoints. Electron-withdrawing substituents such as carbonyl and nitro groups increase acidity under suitable substitution patterns. Vogel pairs the specified more acidic class with DMF/azo violet and weaker phenols with ethylenediamine/o-nitroaniline; n-butylamine is another listed solvent. Methoxide uses the stated benzene–methanol medium with minimal methanol for weak phenols. Aminoethoxide and tetraalkylammonium hydroxide are alternative method-specific titrants. Correct CO2 and solvent background effects.',
      example: 'ArOH+NaOCH3→ArONa+CH3OH. شروط فوجل لا تنقل تلقائياً إلى مثال DMF/thymol blue في ملف المجموعات الوظيفية / conditions are method-specific.',
      pitfall: 'الحموضة الظاهرية تعتمد الوسط؛ لا تعني التحول إلى حمض قوي في الماء. / Acidity is medium-dependent.',
      cards: [['الفينولات الأضعف؟', 'Ethylenediamine/o-nitroaniline in the listed Vogel conditions.'], ['الفئة الأكثر حموضة؟', 'DMF/azo violet؛ راجعي المجموعة المستبدلة وشروط الطريقة.']],
      mcqs: [
        ['هدف المذيب غير المائي؟', 'Why use a nonaqueous solvent?', ['تحسين النهاية / Improve endpoint', 'إضافة N / Add N', 'إلغاء OH / Remove OH', 'تكوين AgI / Form AgI'], 0, 'الماء قد لا يعطي نهاية حادة.', 'Water may not provide a sharp endpoint.'],
        ['المجموعة الساحبة غالباً:', 'An electron-withdrawing group generally:', ['تزيد حموضة الفينول / Increases acidity', 'تلغي OH / Removes OH', 'تولد N2 / Forms N2', 'تزيد M بلا شرط / Always raises M'], 0, 'تثبيت الفينوكسيد يدعم الحموضة.', 'Phenoxide stabilisation supports greater acidity.'],
        ['للفينول الأضعف يذكر الملف:', 'For weaker phenol the handout lists:', ['Ethylenediamine/o-nitroaniline', 'Water/starch', 'DMF/ferric alum', 'CO2/TMS'], 0, 'هذه مطابقة المذيب والدليل.', 'This is the specified pairing.'],
        ['للفئة الأكثر حموضة يذكر:', 'For the more acidic class it lists:', ['DMF/azo violet', 'Water/TMS', 'NaCl/starch', 'CO2/phenol red'], 0, 'هذا اختيار فوجل المذكور.', 'This is the stated Vogel choice.'],
        ['سبب بلانك المذيب؟', 'Why a solvent blank?', ['تصحيح شوائب حمضية / Correct acidic impurities', 'إضافة OH / Add OH', 'مضاعفة M / Double M', 'تغيير Z / Change Z'], 0, 'الخلفية قد تستهلك المعاير.', 'Background acidity consumes titrant.']
      ],
      essays: [
        { ar: 'اربطي حموضة الفينول باختيار المذيب والدليل.', en: 'Relate phenol acidity to solvent/indicator selection.', points: ['حمض ضعيف', 'وسط مائي قد لا يصلح', 'مجموعات ساحبة تزيد الحموضة', 'DMF/azo violet للفئة المذكورة', 'ethylenediamine/o-nitroaniline للأضعف'], answerAr: 'الفينولات الأضعف تحتاج وسطاً أكثر قاعدية. الفئة ذات المجموعات الساحبة تستخدم DMF بحسب شروط فوجل، ولكل وسط دليل ملائم.', answerEn: 'Weaker phenols require a more basic medium. The specified more acidic class uses DMF, with an indicator appropriate to each method.' },
        { ar: 'فسري أثر CO2 والشوائب الحمضية على النتيجة.', en: 'Explain effects of CO2 and acidic impurities.', points: ['الأمينات تمتص CO2', 'تتغير خلفية الوسط', 'الشوائب تستهلك قاعدة', 'قد يزيد المقدار الظاهري', 'حماية وتقييس وبلانك مطابق'], answerAr: 'أي استهلاك قاعدة من الخلفية قد ينسب خطأ إلى الفينول. نقلل التعرض ونصحح البلانك ونستخدم التركيز المقيس.', answerEn: 'Background base consumption can be misassigned to phenol. Limit exposure, correct the matching blank and use standardised concentration.' }
      ]
    },
    {
      title: 'التقييس والأدلة والمراجعة | Standards and final checks', pages: '6',
      ar: 'يُقيّس الميثوكسيد يومياً بحمض البنزويك، ويذكر p-aminobenzoic acid كبديل. thymol blue نحو0.3g/100mL ميثانول ويتغير أصفر لأزرق؛ o-nitroaniline نحو0.15g/100mL بنزين ويتغير أصفر لأحمر برتقالي؛ azo violet محلول مشبع من الصبغة المذكورة ويتغير أحمر لأزرق. يورد المرجع تنقية وتجفيف DMF وإيثيلين داي أمين وتقييس القواعد؛ هذه شروط للكواشف لا قوانين جديدة للحساب. توجد ترتيبات زجاج–أنتيمون وأنتيمون–كالوميل حسب الوسط، ولرباعي ألكيل الأمونيوم زجاج–كالوميل مع محلولKCl ميثانولي في الوصلة الخارجية كما يصف المرجع. قبل الحساب نحدد %OH أو نقاء polyol أو مكافئات الفينول ونختار العامل المناسب.',
      en: 'Standardise methoxide daily with benzoic acid; p-aminobenzoic acid is another listed standard. Thymol blue0.3g/100mL methanol changes yellow-to-blue; o-nitroaniline0.15g/100mL benzene changes yellow-to-orange-red; azo violet changes red-to-blue. Reagent drying/purification and electrode combinations are method-specific. The handout includes glass/antimony and antimony/calomel arrangements, and a methanolic-KCl outer junction for the stated glass/calomel tetraalkylammonium finish. Keep reagent preparation separate from the appropriate OH, purity or acid-equivalent calculation.',
      example: 'For a monoprotic standard: Nbase=(mass/M)/V(L). / A nominal0.1N label does not replace actual standardisation.',
      pitfall: 'عاملا17.01 وM/Z وعامل التعادل لا يتبادلان بين الطرق. / Method factors are not interchangeable.',
      cards: [['معيار الميثوكسيد؟', 'Benzoic acid, with daily standardisation as specified.'], ['ألوان الأدلة؟', 'Thymol blue:Y→B؛ o-nitroaniline:Y→orange-red؛ azo violet:red→blue.']],
      mcqs: [
        ['معيار الميثوكسيد المذكور؟', 'Which standard is listed?', ['Benzoic acid', 'TMS', 'BaSO4', 'NaCl'], 0, 'حمض البنزويك للتقييس.', 'Benzoic acid is used for standardisation.'],
        ['تغير azo violet؟', 'What is the azo-violet transition?', ['Red→blue', 'Blue→black', 'White→purple', 'Green→orange'], 0, 'أحمر لأزرق.', 'The listed transition is red to blue.'],
        ['تغير o-nitroaniline؟', 'What is the o-nitroaniline transition?', ['Yellow→orange-red', 'Blue→black', 'White→purple', 'Red→green'], 0, 'أصفر لأحمر برتقالي.', 'It changes yellow to orange-red.'],
        ['أي تركيز يدخل الحساب؟', 'Which concentration is used?', ['الفعلي بعد التقييس / Standardised', 'الاسمي فقط / Nominal only', 'أي تركيز / Any', 'صفر / Zero'], 0, 'الحساب يعتمد التركيز الفعلي.', 'Use actual working concentration.'],
        ['هل زوج أقطاب واحد مناسب تلقائياً لكل وسط؟', 'Is one electrode pair automatically suitable for all media?', ['لا / No', 'نعم / Yes', 'الوسط لا يهم / Medium irrelevant', 'يعتمد على الاسم فقط / Name only'], 0, 'الملف يذكر ترتيبات مرتبطة بالوسط.', 'The listed arrangements depend on medium.']
      ],
      essays: [
        { ar: 'اشرح التقييس واختيار النهاية قبل حساب الفينول.', en: 'Explain standardisation and endpoint selection before phenol calculation.', points: ['معيار معلوم', 'تحديد N الفعلية', 'دليل مناسب للوسط', 'نهاية جهدية عند ملاءمتها', 'بلانك وحساب مكافئات'], answerAr: 'نحدد التركيز بمعيار، ونختار نهاية مناسبة للمذيب والعينة، ثم نحسب من الحجم المصحح والتركيز الفعلي.', answerEn: 'Standardise against a known reference, select a suitable endpoint, and calculate from corrected titre and actual concentration.' },
        { ar: 'قارن %OH ونقاء polyol ومعايرة الفينول غير المائية.', en: 'Compare OH percentage, polyol purity and nonaqueous phenol titration.', points: ['الأسيلة لكتلة OH', 'Malaprade لنقاء مركب معلوم', 'M وZ وعامل2 للـpolyol', 'الفينول مكافئات حمضية', 'لكل مسار وحدات وبلانك خاصان'], answerAr: 'الأسيلة تعطي نسبة مجموعة، وMalaprade يعطي نقاء مركب معروف البنية، والفينول يحدد بالتعادل في وسط مناسب. نحدد المطلوب قبل اختيار العامل.', answerEn: 'Acetylation gives group mass fraction, Malaprade gives purity of a known structure, and nonaqueous phenol titration measures acid equivalents. Choose the calculation for the actual target.' }
      ]
    }
  ]
});
