import { buildStudyPack } from './buildStudyPack.js';

export const elementAnalysisPack = buildStudyPack({
  fileId: '1D9PH4iFpEJZszKfNJjxv_-GqfjUlVGRY', fileName: 'Quantitative Element analysis .pdf', title: 'التحليل الكمي للعناصر', pageCount: 5,
  sections: [
    {
      title: 'الفكرة والقياس والوحدات | Quantitative elemental analysis', pages: '1',
      ar: 'التحليل الكمي للعناصر يحول إشارة قابلة للقياس إلى كتلة عنصر ثم يقسمها على كتلة العينة ويضرب في 100. Dumas يقيس N2، وKjeldahl يقدر NH3، وModified Stepanow يقيس هاليداً بعد تحويل الرابطة العضوية، والكبريت يحول إلى كبريتات. الكيفي يثبت وجود العنصر فقط. يلزم تجانس وحدات الكتلة، وتمثيل الجزء المسحوب للعينة، ومطابقة البلانك لشروط القياس.',
      en: 'Quantitative elemental analysis converts a measured gas volume, titre or precipitate mass into elemental mass and then percentage. Dumas measures N2, Kjeldahl determines ammonia, modified Stepanow converts organic halogens to halide, and sulfur is converted to sulfate. Keep sample and analyte mass units consistent and use the appropriate blank and aliquot.',
      example: '5 mg N في 50 mg عينة → %N=5/50×100=10%. / The same calculation with 0.005 g and 0.050 g also gives 10%.',
      pitfall: 'قسمة mg على g دون تحويل تعطي خطأ ×1000. / Mixing mass units introduces a thousandfold error.',
      cards: [['القانون الأساسي للنسبة؟', '% element = mass element / mass sample ×100، بوحدات متجانسة.'], ['الكيفي مقابل الكمي للعناصر؟', 'Presence/identity مقابل percentage amount / وجود العنصر مقابل نسبته.']],
      mcqs: [
        ['5mg عنصر في 50mg عينة تساوي:', '5 mg element in 50 mg sample equals:', ['1%', '5%', '10%', '100%'], 2, 'نقسم كتلة العنصر على العينة: 5/50×100=10%.', 'Element mass divided by sample mass gives 10%.'],
        ['أي طريقة تقيس N2؟', 'Which method measures N2?', ['Dumas', 'Kjeldahl', 'Stepanow', 'Zeisel'], 0, 'Dumas تجمع النيتروجين كغاز.', 'Dumas collects molecular nitrogen.'],
        ['ماذا تثبت نتيجة كيفية موجبة؟', 'What does a positive qualitative test establish?', ['وجود العنصر / Element presence', 'نسبته الدقيقة / Exact percentage', 'نقاء كامل / Complete purity', 'كتلته المولية / Molar mass'], 0, 'الوجود لا يحدد الكمية.', 'Presence does not establish amount.'],
        ['50mg تساوي:', '50 mg equals:', ['0.050g', '0.5g', '5g', '50g'], 0, 'نقسم الملليجرام على ألف: 1000mg = 1g.', 'One thousand milligrams equal one gram.'],
        ['ما وظيفة البلانك؟', 'What is the purpose of a blank?', ['حساب مساهمة الكواشف / Account for reagent background', 'إضافة عنصر / Add analyte', 'تغيير الصيغة / Change formula', 'إلغاء الوزن / Avoid weighing'], 0, 'يصحح استجابة غير ناشئة من العينة.', 'It corrects response not attributable to the analyte.']
      ],
      essays: [
        { ar: 'اشرح تحويل نتيجة القياس إلى نسبة عنصر مع مثال ووحدات.', en: 'Explain conversion of a measurement to elemental percentage, including units.', points: ['قياس حجم أو كتلة أو titre', 'تحويل ستوكيومتري لكتلة العنصر', 'تصحيح بلانك عند الحاجة', 'وحدات كتلة متجانسة', 'قسمة على كتلة العينة وضرب 100'], answerAr: 'نحول القياس إلى كتلة عنصر بعامل الطريقة بعد تصحيح الخلفية، ثم %E=mE/W×100. 5mg من N في 50mg تعطي 10%، كما تعطي الكتل بالجرام النتيجة نفسها.', answerEn: 'Convert the corrected measurement to elemental mass with the method factor. Then %E=mE/W×100 using matching units; 5 mg in 50 mg gives 10%.' },
        { ar: 'قارن صور النيتروجين والهالوجين والكبريت التي تقاس في هذه المحاضرة.', en: 'Compare the measured forms of nitrogen, halogens and sulfur in this handout.', points: ['Dumas: N2', 'Kjeldahl: NH3', 'Stepanow: X− ثم AgX', 'الكبريت: sulfate', 'الصورة المقاسة تختلف عن العنصر العضوي الأصلي'], answerAr: 'نحول العنصر العضوي إلى صورة قابلة للقياس: N2 أو NH3، هاليد يستهلك الفضة، أو كبريتات ترسب. لا نزن العنصر الحر في كل الطرق؛ نحسبه من الصورة المحولة.', answerEn: 'The organic element is converted into a measurable form: N2, NH3, halide consuming silver, or sulfate. The elemental mass is inferred from that form rather than always weighing the free element.' }
      ]
    },
    {
      title: 'Dumas: المبدأ والجهاز | Combustion and gas collection', pages: '1–2',
      ar: 'تسخن العينة الموزونة مع CuO عند نحو 700–750°C في تيار CO2 يطرد الهواء. CuO عامل أكسدة، والنحاس الساخن يختزل أكاسيد N إلى N2. يمتص KOH غاز CO2 والأبخرة الحمضية، فيبقى غاز النيتروجين للقياس في nitrometer. تسرب الهواء يضيف N2 غير آتٍ من العينة ويرفع النتيجة. لا يصح استبدال دور النحاس بدور CuO.',
      en: 'A weighed sample is heated with CuO at approximately 700–750°C under a CO2 stream that displaces air. CuO supports oxidation; hot metallic copper reduces nitrogen oxides to N2. KOH removes CO2 and acidic vapours, allowing nitrogen collection in the nitrometer. Air ingress can cause a positive nitrogen error.',
      example: 'Organic N → nitrogen oxides → N2 (hot Cu) → measured volume after CO2 absorption. / خريطة الجهاز تربط دور كل مادة بما يُقاس في النهاية.',
      pitfall: 'KOH لا يمتص N2 في هذه التجربة؛ يمتص CO2. / KOH removes carbon dioxide, not the measured nitrogen.',
      cards: [['CuO مقابل Cu الساخن؟', 'CuO للأكسدة؛ hot Cu لاختزال NOx إلى N2.'], ['CO2 وKOH في Dumas؟', 'CO2 يطرد الهواء؛ KOH يمتص CO2 والأبخرة الحمضية.']],
      mcqs: [
        ['لماذا نمرر CO2؟', 'Why pass CO2?', ['لطرد الهواء / Displace air', 'لإضافة N / Add N', 'لمعايرة NH3 / Titrate NH3', 'لترسيب AgX / Precipitate AgX'], 0, 'هواء الجهاز يحتوي N2 يفسد القياس.', 'Atmospheric nitrogen would contaminate the collected gas.'],
        ['دور النحاس الساخن؟', 'What is the role of hot copper?', ['اختزال NOx إلى N2 / Reduce NOx to N2', 'امتصاص I2 / Absorb I2', 'تكوين NH4Cl / Form NH4Cl', 'دليل لون / Colour indicator'], 0, 'يحول أكاسيد النيتروجين إلى الغاز المقاس.', 'It converts nitrogen oxides to measured nitrogen gas.'],
        ['ماذا يمتص KOH؟', 'What does KOH absorb here?', ['N2', 'CO2', 'AgI', 'BaSO4'], 1, 'يمتص CO2 والأبخرة الحمضية.', 'It absorbs CO2 and acidic vapours.'],
        ['درجة التسخين المذكورة تقريباً؟', 'What temperature range is listed?', ['20–25°C', '100–120°C', '700–750°C', '3000°C'], 2, 'هذه شروط الاحتراق المبسطة في الملف.', 'This is the handout’s approximate combustion range.'],
        ['تسرب الهواء يسبب غالباً:', 'Air leakage tends to cause:', ['زيادة N الظاهرية / High apparent N', 'إلغاء N2 / No nitrogen', 'ترسيب S / Sulfur precipitation', 'ثبات حتمي / Guaranteed no change'], 0, 'الهواء يضيف N2 إلى الغاز المقاس.', 'Air contributes nitrogen unrelated to the sample.']
      ],
      essays: [
        { ar: 'اشرح مراحل Dumas مع وظيفة CuO وCu وCO2 وKOH.', en: 'Describe Dumas analysis and the role of CuO, Cu, CO2 and KOH.', points: ['عينة معلومة وCuO', 'تسخين 700–750°C', 'CO2 يطرد الهواء', 'Cu يختزل NOx', 'KOH يمتص CO2 ويقاس N2'], answerAr: 'تحترق العينة مع CuO بعد طرد الهواء بـCO2. تختزل أكاسيد N بالنحاس الساخن، ويزال CO2 بـKOH. حجم N2 المصحح هو أساس الحساب.', answerEn: 'After CO2 purging, the sample is oxidised with CuO. Hot Cu reduces nitrogen oxides, KOH removes CO2, and the corrected N2 volume provides the quantitative result.' },
        { ar: 'نتيجة Dumas أعلى من المتوقع؛ فسّر أثر عدم طرد الهواء وعدم امتصاص CO2.', en: 'Explain high Dumas results caused by incomplete air purging or CO2 absorption.', points: ['القياس يعتمد حجم N2', 'الهواء يحتوي N2', 'CO2 غير الممتص يزيد الغاز', 'الزيادة تنسب خطأ إلى N', 'فحص الإحكام والامتصاص والبلانك'], answerAr: 'كل غاز متبقٍ يحتسب خطأ ضمن النيتروجين. الهواء يضيف N2 وCO2 غير الممتص يرفع الحجم، فتزيد %N المحسوبة. يراجع الإحكام والطرد وكفاءة الامتصاص.', answerEn: 'Residual air adds N2 and unabsorbed CO2 adds non-nitrogen volume. Assigning either excess to sample nitrogen biases the result high. Check purging, seals and absorption.' }
      ]
    },
    {
      title: 'حساب Dumas وتصحيح الغاز | Dumas calculation', pages: '2',
      ar: 'قانون الملف: %N = F×P×1.2502×100 / [(1+0.003663T)×760×1000×W]. F حجم N2 المصحح mL، P الضغط المصحح mmHg، T بالـ°C، W بالجرام. 1.2502 كتلة لتر N2 عند الظروف المرجعية بوحدة g/L؛ 1000 لتحويل mL إلى L. يستخدم الحجم والضغط المصححان وفق طريقة جمع الغاز؛ لا نكرر تصحيحاً أجري مسبقاً.',
      en: 'Use the handout expression with F in mL, corrected P in mmHg, T in °C and W in g. The density factor 1.2502 g/L and the 1000 mL/L conversion turn corrected gas volume into nitrogen mass. The temperature factor is 1+0.003663T; it is not a Kelvin substitution. Avoid double-correcting already corrected gas data.',
      example: 'W=0.050g, F=1.50mL, P=740mmHg, T=20°C → %N≈3.40. / Numerator 138772.2; denominator 40783.88 gives approximately 3.40%.',
      pitfall: 'معادلة 1+aT تستعمل °C؛ قانون الغاز المثالي بصيغة PV=nRT يستعمل K. / Do not mix the two temperature conventions.',
      cards: [['وحدة W في Dumas؟', 'g، بينما حجم F بالـmL والضغط mmHg وT بالـ°C في معادلة الملف.'], ['لماذا مقام 1000؟', 'تحويل mL إلى L عند استعمال كثافة N2 بوحدة g/L.']],
      mcqs: [
        ['وحدة T في قانون الملف؟', 'Which temperature unit is used in the handout formula?', ['°C', 'K مباشرة / Directly', 'ppm', 'mmHg'], 0, 'لأن التصحيح مكتوب 1+0.003663T.', 'The 1+aT expression requires Celsius.'],
        ['وحدة كتلة W؟', 'What unit is required for W?', ['g', 'mg دون تحويل / mg directly', 'mL', 'L'], 0, 'القانون المكتوب يتطلب الجرام.', 'The stated equation requires grams.'],
        ['ما نتيجة مثال الملف؟', 'What is the result of the worked handout example?', ['0.34%', '3.40%', '34.0%', '68.0%'], 1, 'بالتعويض بالحجم والضغط والحرارة والكتلة نحصل على 3.40%.', 'Substitution gives approximately 3.40%.'],
        ['مضاعفة F مع ثبات الباقي تجعل %N:', 'Doubling F with other inputs fixed makes %N:', ['النصف / Half', 'الضعف / Double', 'ثابتة / Unchanged', 'صفراً / Zero'], 1, 'النسبة تتناسب طردياً مع الحجم المصحح.', 'Percentage is proportional to corrected nitrogen volume.'],
        ['إذا استعملت mg مكان g دون تحويل فستكون النتيجة:', 'If mg is inserted instead of g without conversion, the result is:', ['أصغر 1000 مرة / 1000 times smaller', 'أكبر 1000 مرة / 1000 times larger', 'نفسها / Identical', 'ضعفاً / Double'], 0, 'المقام يصبح أكبر 1000 مرة.', 'The numerical denominator becomes one thousand times larger.']
      ],
      essays: [
        { ar: 'احسب %N لمثال Dumas في الملف مع تعريف الرموز والوحدات.', en: 'Calculate the handout Dumas example, defining the variables and units.', points: ['F=1.50mL وP=740mmHg', 'T=20°C', 'W=0.050g', 'التعويض في القانون بعامل 1000', 'النتيجة 3.40%'], answerAr: 'نعوض F=1.50 وP=740 وT=20 وW=0.050 في القانون؛ (1+0.003663×20)=1.07326، فتكون %N≈3.40%.', answerEn: 'Insert F=1.50 mL, P=740 mmHg, T=20°C and W=0.050 g. The temperature factor is 1.07326 and the nitrogen result is approximately 3.40%.' },
        { ar: 'ميّز بين تصحيح الحرارة في معادلة فوجل واستعمال PV=nRT.', en: 'Distinguish the temperature convention in the Vogel expression from PV=nRT.', points: ['1+aT مبني على مرجع 0°C', 'T فيه مئوية', 'PV=nRT يتطلب K', 'T(K)=T(°C)+273.15', 'عدم تكرار التصحيح'], answerAr: 'صيغة 1+aT تصحح نسبة الحجم إلى مرجع 0°C فتأخذ T المئوية. قانون الغاز المثالي يتطلب الحرارة المطلقة بالكلفن. لا نستبدل K مكان °C داخل 1+aT ولا نعيد تصحيح بيانات مصححة.', answerEn: 'The 1+aT factor is referenced to 0°C and uses Celsius. PV=nRT uses absolute Kelvin temperature. Do not insert Kelvin into the first expression or correct the same data twice.' }
      ]
    },
    {
      title: 'Kjeldahl: الهضم والتقطير والقيود | Digestion and ammonia', pages: '2–3',
      ar: 'تهضم العينة بحمض الكبريتيك المركز ومحفز ليصبح N المناسب للطريقة أمونيوم. بعد جعل الوسط قلوياً تتحرر NH3، وتقطر إلى حمض قياسي معلوم ثم يعاير الفائض. التسلسل: digestion → alkalisation → distillation → absorption → titration. الطريقة العادية لا تشمل مباشرةً كل N؛ nitro وnitroso وazo وبعض N الحلقي تحتاج تعديلات. المحفز يسرع الهضم وليس بديلاً لتحويل الأمونيوم إلى أمونيا.',
      en: 'Kjeldahl digestion with concentrated sulfuric acid and a catalyst converts suitable nitrogen to ammonium. Alkali releases NH3, which is distilled into standard acid; the excess acid is determined. Ordinary Kjeldahl does not directly cover every nitrogen functionality: nitro, nitroso, azo and some heterocyclic nitrogen require modification.',
      example: '(NH4)2SO4 + 2NaOH → Na2SO4 + 2NH3 + 2H2O; NH3 + HCl → NH4Cl. / Two ammonium nitrogens yield two ammonia molecules.',
      pitfall: 'لا تقولي إن Kjeldahl العادية تقيس كل صور N بلا استثناء. / Ordinary Kjeldahl is not universal for all nitrogen forms.',
      cards: [['مراحل Kjeldahl؟', 'Digestion → alkalisation → distillation → acid absorption → titration.'], ['أهم قيد؟', 'Nitro/nitroso/azo and some heterocyclic N may need modifications.']],
      mcqs: [
        ['صورة N بعد الهضم المناسب؟', 'What form of N results from suitable digestion?', ['أمونيوم / Ammonium', 'AgCN', 'NaX', 'SO4²− فقط / Only'], 0, 'النيتروجين المناسب يتحول إلى أملاح أمونيوم.', 'Suitable nitrogen is converted to ammonium salts.'],
        ['لماذا نضيف NaOH بعد الهضم؟', 'Why add NaOH after digestion?', ['لتحرير NH3 / Release NH3', 'لتكوين N2 فقط / Only N2', 'لترسيب AgI / Precipitate AgI', 'لإزالة C فقط / Remove C only'], 0, 'القلوي يحول NH4+ إلى NH3.', 'Alkali converts ammonium into ammonia.'],
        ['ما الغاز الذي يقطر؟', 'Which gas is distilled?', ['NH3', 'N2', 'O2', 'Cl2'], 0, 'الأمونيا هي الصورة المحددة بالمعايرة.', 'Ammonia is determined through the titration.'],
        ['أي N قد يحتاج تعديلاً؟', 'Which nitrogen type may require modification?', ['Nitro', 'Ammonium مناسب / Suitable', 'كل الأمينات دائماً مستحيلة / All amines impossible', 'لا شيء / None'], 0, 'nitro من القيود المذكورة ص 3.', 'Nitro nitrogen is among the stated limitations.'],
        ['أين تستقبل NH3؟', 'Where is NH3 received?', ['حمض قياسي معلوم / Known standard acid', 'TMS', 'بلورة سيليكا / Silica crystal', 'هواء مفتوح / Open air'], 0, 'تستهلك الأمونيا جزءاً من الحمض القياسي.', 'Ammonia consumes part of the standard acid.']
      ],
      essays: [
        { ar: 'اشرح Kjeldahl بالمعادلات وقيود الطريقة.', en: 'Describe Kjeldahl analysis, its reactions and limitations.', points: ['هضم H2SO4 ومحفز', 'تكوين أمونيوم', 'قلوي يحرر NH3', 'تقطير واستقبال ومعايرة', 'ذكر فئات N غير المناسبة مباشرة'], answerAr: 'يهضم N المناسب إلى أمونيوم، ويحرره NaOH كأمونيا لتقطيرها إلى حمض معلوم. NH3+HCl→NH4Cl. nitro وnitroso وazo وبعض N الحلقي تحتاج تعديلات.', answerEn: 'Suitable nitrogen is digested to ammonium, released as NH3 with alkali and distilled into known acid. NH3 forms NH4Cl with HCl. Several nitrogen functionalities require modified procedures.' },
        { ar: 'قارن صورة النيتروجين المقاسة في Dumas وKjeldahl ومصدر الإشارة.', en: 'Compare the measured nitrogen form and signal in Dumas and Kjeldahl.', points: ['Dumas احتراق', 'N2 وحجمه المصحح', 'Kjeldahl هضم', 'NH3 واستهلاك الحمض', 'اختلاف قيود الطريقة وتصحيحاتها'], answerAr: 'Dumas يعتمد حجم N2 بعد إزالة الغازات الأخرى، وKjeldahl يعتمد مكافئات NH3 التي تستهلك الحمض بعد الهضم. لا يمكن تبادل قانون حجم الغاز بقانون المعايرة.', answerEn: 'Dumas uses corrected N2 gas volume after removing other gases. Kjeldahl uses the acid equivalents consumed by distilled NH3. Their signals, corrections and applicability differ.' }
      ]
    },
    {
      title: 'حساب Kjeldahl واتجاه البلانك | Acid equivalents and blanks', pages: '2–3',
      ar: '1mL من حمض 0.04N يقابل 0.5603mg N. قانون الملف %N=100×(V1−V2)×0.5603/W مع W بالـmg وV1,V2 كمكافئات حمض مستهلكة للعينة والبلانك. إذا كانت القراءات الخام هي NaOH لمعايرة فائض حمض ثابت، فحجم قاعدة البلانك أكبر ونستخدم Vblank−Vsample بعد توحيد المكافئات. لا نخلط تسميتي الحجمين؛ نشتق الاتجاه من الحمض الذي استهلكته NH3.',
      en: 'At 0.04 N, each mL acid equivalent corresponds to 0.5603 mg N. The handout’s V1−V2 expression uses sample-minus-blank acid-consumption equivalents. If instead the raw readings are base titres of equal initial acid excess, use blank-minus-sample base equivalents. Define the recorded volume before choosing a sign.',
      example: 'W=50mg, acid-equivalent difference=10.0−0.2=9.8mL → %N=100×9.8×0.5603/50=10.98%. / The same factor must not be used unchanged at another normality.',
      pitfall: 'الفرق الموجب ليس حفظاً لـVs−Vb دائماً؛ يعتمد على ما تتم معايرته فعلاً. / Blank direction depends on the measured species.',
      cards: [['1mL حمض 0.04N يقابل كم N؟', '0.5603mg N؛ العامل يتناسب مع normality.'], ['اتجاه البلانك في معايرة فائض الحمض بقاعدة؟', 'Base titre blank > sample؛ الفرق Vb−Vs يمثل NH3 equivalents.']],
      mcqs: [
        ['عامل N عند 0.04N بوحدة mg/mL هو:', 'What is the N factor at 0.04 N in mg/mL?', ['0.05603', '0.5603', '5.603', '14.01'], 1, '14.007×0.04=0.56028mg لكل mL.', '14.007×0.04 gives about 0.5603 mg per mL.'],
        ['نتيجة فرق 9.8mL لعينة 50mg؟', 'What result follows from 9.8 mL equivalent difference and 50 mg sample?', ['1.098%', '10.98%', '21.96%', '98%'], 1, 'بالتعويض مع الكتلة بالملليجرام: 100×9.8×0.5603/50≈10.98%.', 'The substitution gives approximately 10.98%.'],
        ['في معايرة فائض حمض متساوٍ بـNaOH أي الحجمين أكبر؟', 'For back-titration of equal acid portions with NaOH, which titre is larger?', ['البلانك / Blank', 'العينة دائماً / Always sample', 'لا فرق / No difference', 'الحجمان صفر / Both zero'], 0, 'NH3 استهلكت حمضاً في العينة فاحتاجت قاعدة أقل.', 'Sample ammonia has consumed acid, leaving less for base titration.'],
        ['مضاعفة normality تستلزم:', 'Doubling normality requires:', ['مضاعفة عامل mg/mL / Double the mg/mL factor', 'ثبات العامل / Keep factor unchanged', 'إلغاء W / Omit W', 'قسمة العامل على 1000 / Divide factor by 1000'], 0, 'الكتلة المقابلة لكل mL تتناسب مع النورمالية.', 'Analyte equivalent per mL scales with normality.'],
        ['W في مثال 0.5603 تستخدم بالـ:', 'W in the 0.5603-factor example is expressed in:', ['mg', 'L', 'mL', 'ppm'], 0, 'العامل يعطي mg N، فيلزم mg للعينة.', 'The factor yields mg N, requiring sample mass in mg.']
      ],
      essays: [
        { ar: 'حل مثال Kjeldahl وفسّر معنى 0.5603.', en: 'Solve the Kjeldahl example and explain the 0.5603 factor.', points: ['N له مكافئ 14.007g', '0.04N يعطي 0.5603mg/mL', 'فرق الحمض 9.8mL', 'W=50mg', '10.98%'], answerAr: 'كل mL من 0.04N يمثل 0.04mmol NH3 وبالتالي 0.5603mg N. فرق 9.8mL يعطي 5.491mg N؛ القسمة على 50mg والضرب في100 تعطي 10.98%.', answerEn: 'One mL 0.04 N represents 0.04 mmol ammonia, or 0.5603 mg N. A 9.8 mL difference gives about 5.491 mg N and 10.98% in 50 mg sample.' },
        { ar: 'لماذا يكون اتجاه طرح البلانك مختلفاً بين مكافئات الحمض المستهلك وقراءات القاعدة الخام؟', en: 'Why do acid-consumption equivalents and raw base titres have opposite blank directions?', points: ['نفس الحمض الابتدائي', 'NH3 تستهلك الحمض', 'الحمض المستهلك أعلى للعينة', 'الحمض الباقي ومعاير القاعدة أعلى للبلانك', 'التحويل إلى مكافئات قبل الطرح'], answerAr: 'العينة تستهلك حمضاً أكثر بسبب NH3، لكنها تترك حمضاً أقل للمعايرة بقاعدة. لذلك sample−blank لاستهلاك الحمض يقابل blank−sample لقراءة القاعدة عند ثبات الحمض والنورمالية.', answerEn: 'Ammonia increases acid consumed but decreases acid remaining. Thus sample-minus-blank acid consumption corresponds to blank-minus-sample raw base titre, after matching equivalent concentrations.' }
      ]
    },
    {
      title: 'Modified Stepanow للهالوجينات | Halogen conversion', pages: '3',
      ar: 'Cl وBr وI العضوية تختزل بالصوديوم في monoethanolamine مع dioxan عند الحاجة إلى NaX الذائب. بعد التحضير والتحميض بحمض النيتريك يضاف فائض معلوم AgNO3 فيترسب AgX. تعاير Ag+ الباقية بـKSCN، وferric alum دليل النهاية. قبل النهاية يستهلك Ag+ الثيوسيانات؛ أول فائض SCN− يولد لوناً مع Fe(III). لا تعتمد الطريقة على فلوريد ضمن نطاق هذا الملف.',
      en: 'Modified Stepanow converts organic Cl, Br or I to soluble NaX using sodium in the stated medium. Nitric-acid acidification precedes addition of known excess AgNO3. Halide forms AgX; residual Ag+ is back-titrated with thiocyanate using ferric alum. The endpoint appears when a small excess SCN− can complex Fe(III). Fluorine is outside this handout’s scope.',
      example: 'X− + Ag+ → AgX↓; Ag+ + SCN− → AgSCN↓; Fe3+ + SCN− ⇌ coloured complex (endpoint). / الناتجان الفضيّان يستهلكان Ag+ بنسبة 1:1.',
      pitfall: 'KSCN يعاير Ag+ الزائدة، وليس الهالوجين العضوي مباشرة. / Thiocyanate measures excess silver.',
      cards: [['ماذا يحدث أولاً للهالوجين العضوي؟', 'Reduction to soluble NaX قبل ترسيب AgX / before silver precipitation.'], ['ما المعاير والدليل؟', 'KSCN back titrant; ferric alum indicator.']],
      mcqs: [
        ['ما ناتج تحويل الهالوجين؟', 'What is the halogen conversion product?', ['NaX', 'NH3', 'SO4²−', 'N2'], 0, 'يتحول إلى هاليد صوديوم ذائب.', 'A soluble sodium halide is formed.'],
        ['أي حمض للتحميض المذكور؟', 'Which acid is specified for acidification?', ['HNO3', 'HCl', 'HI', 'HBr'], 0, 'حمض النيتريك لا يضيف الهاليد المراد قياسه.', 'Nitric acid does not introduce the target halide.'],
        ['ما الذي يعايره KSCN؟', 'What does KSCN determine?', ['Ag+ الزائدة / Excess Ag+', 'NH3', 'OH فقط / Only', 'CO2'], 0, 'الثيوسيانات ترسب الفضة المتبقية.', 'Thiocyanate precipitates the remaining silver.'],
        ['دليل النهاية هو:', 'Which indicator is used?', ['Ferric alum', 'Starch', 'TMS', 'Phenol red هنا / Here'], 0, 'Fe(III) يكشف أول فائض ثيوسيانات.', 'Fe(III) detects a small thiocyanate excess.'],
        ['أي عناصر يغطيها الملف بهذه الطريقة؟', 'Which halogens does the handout cover?', ['Cl, Br, I', 'F فقط / Only', 'O, S', 'C, H'], 0, 'النطاق المذكور كلور وبروم ويود.', 'The stated scope is chlorine, bromine and iodine.']
      ],
      essays: [
        { ar: 'اشرح Modified Stepanow من الهالوجين العضوي حتى النهاية.', en: 'Describe modified Stepanow from organic halogen to endpoint.', points: ['تحويل إلى NaX', 'وسط monoethanolamine وفق الطريقة', 'تحميض HNO3', 'فائض AgNO3 يعطي AgX', 'KSCN وferric alum للفائض'], answerAr: 'بعد التحويل إلى هاليد ذائب والتحميض بالنيتريك نضيف فضة زائدة. الهاليد يستهلك جزءاً، ونعاير الباقي بالثيوسيانات إلى لون Fe(III) مع فائض SCN−.', answerEn: 'Convert to soluble halide, acidify with nitric acid, and add excess silver. Determine residual Ag+ with thiocyanate; excess SCN− forms the ferric endpoint colour.' },
        { ar: 'فسر لماذا استخدام HCl للتحميض قد يرفع تقدير الكلور.', en: 'Explain why HCl acidification can raise an apparent chlorine result.', points: ['HCl يضيف Cl−', 'Cl− يستهلك Ag+', 'يزداد AgCl غير العيني', 'يقل titre KSCN', 'ينسب استهلاك الفضة خطأ للعينة'], answerAr: 'كلوريد الحمض يستهلك فضة إضافية فيقل المعاير الرجعي، فيبدو أن العينة احتوت كلوراً أكثر. لذلك يُتبع التحميض بالنيتريك المذكور ولا يضاف هاليد إلى القياس.', answerEn: 'Added chloride consumes Ag+ and lowers the residual-silver titre. Assigning that extra consumption to the sample biases chlorine high. Follow the nitric-acid medium specified by the method.' }
      ]
    },
    {
      title: 'حساب الهالوجين وعامل التركيز | Halogen calculation', pages: '3',
      ar: 'عند 0.05N: %X=[V1−(V2+V3)]×f×100/W. V1 فضة مضافة، V2 ثيوسيانات مستهلكة، V3 فضة استهلكها بلانك الكواشف، W بالـmg. f للكلور1.773، للبروم3.996، لليود6.346 mg/mL. لا نعامل حجم SCN للبلانك باعتباره V3 مباشرة؛ V3 هنا استهلاك فضة الخلفية. إذا اختلفت normality نحول الأحجام إلى مكافئات.',
      en: 'At matching 0.05 N concentrations, subtract residual-silver and reagent-blank consumption from added AgNO3. Factors are 1.773 mg Cl, 3.996 mg Br and 6.346 mg I per mL. W is in mg. V3 means silver consumed by the reagent blank, not an unconverted raw blank SCN titre. For unequal concentrations use equivalents rather than subtracting raw volumes.',
      example: 'V1=10.00, V2=6.00, V3=0.10mL, W=50mg: net=3.90mL؛ %Cl=3.90×1.773×100/50=13.83%. / Net silver consumption is the analyte signal.',
      pitfall: 'لا تطبقي معامل 0.05N على 0.10N؛ يتضاعف العامل. / Normality is built into the factor.',
      cards: [['عوامل 0.05N للهالوجين؟', 'Cl 1.773؛ Br 3.996؛ I 6.346 mg/mL.'], ['ما المقصود بـV3؟', 'AgNO3 consumed by the reagent blank / استهلاك فضة الكواشف، وليس أي قراءة بلانك خام.']],
      mcqs: [
        ['صافي 10−(6+0.1) يساوي:', 'What is 10−(6+0.1)?', ['3.9mL', '4.1mL', '16.1mL', '0.1mL'], 0, 'نطرح الفضتين المتبقية والخلفية.', 'Subtract residual and background silver equivalents.'],
        ['عامل الكلور عند 0.05N هو:', 'What is the chlorine factor at 0.05 N?', ['1.773mg/mL', '0.5603mg/mL', '0.1374', '17.01mg/mL'], 0, 'نضرب النورمالية في الكتلة المكافئة: 0.05×35.46=1.773mg/mL.', '0.05×35.46 gives 1.773 mg/mL.'],
        ['مثال 3.90mL و50mg يعطي %Cl:', '3.90 mL and 50 mg give which chlorine percentage?', ['1.383%', '13.83%', '27.66%', '78%'], 1, 'نحول الحجم إلى كتلة كلور ثم نسبة: 3.90×1.773×100/50≈13.83%.', 'Applying the factor gives 13.83%.'],
        ['إذا اختلف تركيز AgNO3 وKSCN نطرح:', 'If AgNO3 and KSCN concentrations differ, subtract:', ['المكافئات / Equivalents', 'الأحجام فقط / Raw volumes only', 'الألوان / Colours', 'درجات الحرارة / Temperatures'], 0, 'N×V يضمن مقارنة نفس الكمية الكيميائية.', 'N×V compares equivalent chemical amounts.'],
        ['أي عامل mg/mL أكبر عند نفس normality؟', 'Which has the largest mg/mL factor at the same normality?', ['Cl', 'Br', 'I', 'كلها متساوية / All equal'], 2, 'اليود أعلى كتلة ذرية.', 'Iodine has the highest atomic mass.']
      ],
      essays: [
        { ar: 'حل مثال الكلور 10.00 و6.00 و0.10mL لعينة 50mg.', en: 'Solve the chlorine example with 10.00, 6.00 and 0.10 mL for a 50 mg sample.', points: ['تعريف V1 وV2 وV3', 'صافي 3.90mL', 'f=1.773mg/mL', 'كتلة Cl=6.9147mg', 'النسبة 13.83%'], answerAr: 'الصافي=10−6−0.1=3.9mL. كتلة الكلور=3.9×1.773=6.9147mg، والنسبة=6.9147/50×100=13.83%.', answerEn: 'Net consumption is 3.90 mL. Multiply by 1.773 to obtain 6.9147 mg Cl, then divide by 50 mg and multiply by 100: 13.83%.' },
        { ar: 'اشرح لماذا لا تطرح الأحجام الخام مع اختلاف النورمالية.', en: 'Explain why raw volumes cannot be subtracted when normalities differ.', points: ['الحجم ليس كمية وحده', 'المكافئات=N×V/1000', 'حساب Ag المضافة', 'طرح SCN المكافئة والخلفية', 'تحويل المكافئات إلى كتلة X'], answerAr: '1mL من0.10N يحتوي ضعف مكافئات1mL من0.05N. نحسب كل N×V ثم نطرح المكافئات، وبعدها نحول الباقي إلى كتلة الهالوجين؛ عوامل الملف تفترض0.05N.', answerEn: 'One mL 0.10 N contains twice the equivalents of one mL 0.05 N. Subtract matched equivalents, not volumes, then convert the net to halogen mass.' }
      ]
    },
    {
      title: 'الكبريت: الصهر ثم التقدير الوزني | Sulfur fusion and gravimetry', pages: '4',
      ar: 'العينة الكبريتية المناسبة غير المتطايرة تصهر مع Na2CO3–KNO3 لتحويل S إلى sulfate. يذاب المصهور وتزال المواد غير الذائبة حسب الطريقة، ثم يحمض بـHCl وتضاف BaCl2 لترسيب BaSO4. يفصل الراسب ويغسل ويجفف ويحرق ويبرد قبل الوزن. العامل 0.1374 هو نسبة كتلة S إلى كتلة BaSO4، وليس نسبة العينة التي تؤخذ اعتباطاً.',
      en: 'Suitable nonvolatile sulfur compounds undergo oxidative carbonate/nitrate fusion to sulfate. After dissolution and prescribed cleanup, acidic BaCl2 precipitation gives BaSO4. Filter, wash, dry, ignite, cool and weigh. The conversion factor 0.1374 is the mass fraction of sulfur in barium sulfate.',
      example: '%S=B×0.1374×100/W. B=50mg BaSO4, W=30mg sample → 22.90%S. / Precipitate mass may exceed sample mass because barium and oxygen come from reagents.',
      pitfall: '50mg راسب من30mg عينة ليس مستحيلاً؛ الراسب يحتوي كتلة الكاشف أيضاً. / Product mass need not be below sample mass.',
      cards: [['صورة الكبريت بعد الصهر؟', 'SO4²− / sulfate، ثم BaSO4 في المسار الوزني.'], ['عامل تحويل BaSO4 إلى S؟', '32.06/233.39≈0.1374؛ استعملي نفس وحدة الكتلة لـB وW.']],
      mcqs: [
        ['مزيج الصهر هو:', 'Which fusion mixture is used?', ['Na2CO3–KNO3', 'NaCl–KI', 'TMS–DMF', 'Cu–Ag فقط / Only'], 0, 'هذا مزيج الأكسدة المذكور.', 'This is the specified oxidative fusion mixture.'],
        ['أي صورة تتكون للكبريت؟', 'Which sulfur form is produced?', ['Sulfate', 'N2', 'NH3', 'NaX'], 0, 'الأكسدة تحول S إلى SO4²−.', 'Oxidation converts sulfur to sulfate.'],
        ['أي راسب يوزن؟', 'Which precipitate is weighed?', ['BaSO4', 'AgCl', 'RSAg', 'AgSCN'], 0, 'Ba2+ يرسب الكبريتات.', 'Barium precipitates sulfate.'],
        ['عامل0.1374 يمثل:', 'The factor 0.1374 represents:', ['كتلة S/كتلة BaSO4 / S mass fraction in BaSO4', 'pH', 'حجم NH3 / NH3 volume', 'عدد OH / OH count'], 0, 'نسبة كتلة الكبريت إلى الكتلة المولية للراسب.', 'It is the sulfur-to-barium-sulfate mass ratio.'],
        ['50mg BaSO4 من30mg عينة تعطي:', '50 mg BaSO4 from 30 mg sample gives:', ['2.29%', '22.9%', '45.8%', '166.7%S'], 1, 'نحول الراسب إلى كبريت: 50×0.1374×100/30=22.9%.', 'Use the elemental conversion factor before calculating the percentage.']
      ],
      essays: [
        { ar: 'اشرح تقدير S وزنيّاً من الصهر حتى الوزن.', en: 'Describe sulfur gravimetry from fusion to weighing.', points: ['صهر Na2CO3/KNO3', 'تكوين sulfate وإذابة المصهور', 'تحميض HCl', 'ترسيب BaSO4 وفصله ومعالجته', 'حساب S بعامل0.1374'], answerAr: 'نحول S إلى كبريتات بالصهر، ثم نذيب ونحضر المحلول ونرسب BaSO4. بعد الغسل والتجفيف والحرق والتبريد نزن، ونحسب %S=B×0.1374×100/W.', answerEn: 'Fusion converts sulfur to sulfate. Dissolve and prepare the solution, precipitate BaSO4, then filter, wash, dry, ignite, cool and weigh. Apply the 0.1374 sulfur factor.' },
        { ar: 'فسر إمكان زيادة كتلة BaSO4 على كتلة العينة، واحسب مثال الملف.', en: 'Explain why BaSO4 can outweigh the sample and calculate the handout example.', points: ['الراسب ليس S نقي', 'يحتوي Ba وO من الكواشف', '50×0.1374=6.87mg S', 'كتلة العينة30mg', '22.9% لا166.7%'], answerAr: 'الراسب يحمل باريوم وأكسجين إضافيين؛ كتلة S فيه فقط6.87mg. نسبتها في30mg هي22.9%، ولا يصح قسمة كتلة الراسب مباشرة على العينة كأنها كتلة كبريت.', answerEn: 'BaSO4 incorporates reagent-derived barium and oxygen. Its sulfur mass is 6.87 mg, giving 22.9% in 30 mg sample; the precipitate/sample ratio is not the sulfur percentage.' }
      ]
    },
    {
      title: 'الكبريت: طريقة البنزيدين الحجمية | Volumetric sulfate finish', pages: '4–5',
      ar: 'بعد تحضير sulfate بالطريقة السابقة يمكن ترسيب benzidine sulfate باستخدام benzidine hydrochloride ثم فصل وغسل الراسب ومعايرته بـNaOH ودليل phenol red. في الملف: 1mL من0.02N NaOH يقابل0.32mg S؛ %S=V×0.32×100/W، وW بالـmg. هذه نهاية حجمية بعد خطوة ترسيب، وليست وزن BaSO4. عامل0.32 يخص التركيز والستوكيومترية المذكورين.',
      en: 'The alternative sulfur finish precipitates benzidine sulfate, isolates and washes it, then titrates with 0.02 N NaOH using phenol red. The handout factor is 0.32 mg S per mL, so %S=V×0.32×100/W with W in mg. Although precipitation is involved, the final quantitative signal is a volume rather than BaSO4 mass.',
      example: 'V=5.0mL, W=30mg → mS=1.60mg → %S=5.33%. / Do not combine the 0.32 volumetric factor with a BaSO4 mass.',
      pitfall: 'Phenol red هنا ليس phenolphthalein في أستلة OH. / Indicators belong to their own methods.',
      cards: [['ما الراسب والنهاية في مسار S الحجمي؟', 'Benzidine sulfate ثم NaOH0.02N وphenol red.'], ['العامل الحجمي للكبريت؟', '1mL0.02N NaOH ≡0.32mgS في هذا المسار.']],
      mcqs: [
        ['الراسب في المسار الحجمي؟', 'What is precipitated in the volumetric route?', ['Benzidine sulfate', 'AgI', 'CuO', 'TMS'], 0, 'الكبريتات تترسب كبنزيدين sulfate.', 'Sulfate is isolated as benzidine sulfate.'],
        ['المعاير هو:', 'Which titrant is used?', ['NaOH0.02N', 'KSCN0.05N', 'HCl0.04N', 'HIO4'], 0, 'هذه النهاية المذكورة في الملف.', 'This is the stated volumetric finish.'],
        ['الدليل المذكور هو:', 'Which indicator is specified?', ['Phenol red', 'Starch', 'Ferric alum', 'Thymol blue هنا / Here'], 0, 'الفينول ريد مستخدم لهذا المسار.', 'Phenol red is specified for this route.'],
        ['5mL تعادل كم mgS؟', 'How many mg S correspond to 5 mL?', ['0.16', '1.60', '16.0', '5.0'], 1, 'الحجم مضروباً في العامل: 5×0.32=1.60mg.', 'Multiply the volume by 0.32 mg/mL.'],
        ['1.60mgS في30mg تعطي:', '1.60 mg S in 30 mg gives:', ['0.533%', '5.33%', '53.3%', '18.75%'], 1, 'نقسم كتلة الكبريت على العينة: 1.60/30×100=5.33%.', 'Element mass over sample mass gives 5.33%.']
      ],
      essays: [
        { ar: 'اشرح النهاية الحجمية للكبريت واحسب مثال5mL لعينة30mg.', en: 'Describe the volumetric sulfur finish and calculate 5 mL for a 30 mg sample.', points: ['sulfate من التحضير', 'ترسيب benzidine sulfate وفصله', 'NaOH0.02N وphenol red', 'كتلة S=1.60mg', 'النسبة5.33%'], answerAr: 'نرسب كبريتات البنزيدين ثم نعاير الراسب المغسول بالقلوي القياسي.5×0.32=1.60mg S، ومن30mg عينة نحصل على5.33%.', answerEn: 'Isolate washed benzidine sulfate and titrate with the stated alkali/indicator. Five mL corresponds to 1.60 mg S and 5.33% in 30 mg sample.' },
        { ar: 'لماذا تعد الطريقة حجمية رغم وجود خطوة ترسيب؟', en: 'Why is this a volumetric method despite a precipitation step?', points: ['الترسيب تجهيز وفصل', 'الناتج لا يوزن كإشارة نهائية', 'قياس حجمNaOH', 'عاملmgS لكلmL', 'مقارنتها بوزنBaSO4 في المسار الوزني'], answerAr: 'تصنيف النهاية يتبع ما نقيسه: هنا حجمNaOH لتحويله إلى كتلةS، أما مسارBaSO4 فيقيس كتلة راسب مباشرة ثم يستخدم عاملاً وزنيّاً.', answerEn: 'The classification follows the final measurement. Here NaOH volume is converted to sulfur mass; the BaSO4 route instead measures precipitate mass and applies a gravimetric factor.' }
      ]
    },
    {
      title: 'مراجعة الطرق والأخطاء الحسابية | Method selection and error checks', pages: '5',
      ar: 'لأي سؤال اكتبي: العنصر → الصورة المقاسة → الكاشف → الإشارة → العامل ووحدته → اتجاه البلانك. القوانين لا تتبادل: كثافةN2 ليست عاملHCl، وAgNO3 للهالوجين لا تستخدم عاملBaSO4، و0.32 يخص نهايةS الحجمية. بعد الحساب افحصي المعقولية: النسبة بين0 و100 لعينة مفردة صحيحة، والبلانك واتجاهه واضحان، وكتلة الجزء المسحوب هي المستخدمة.',
      en: 'For each method state the element, measured form, reagent, signal, conversion factor and blank convention. Do not interchange nitrogen gas-density, acid-equivalent, halogen-silver or sulfate factors. Check mass units, aliquot size, concentration assumptions and a physically plausible percentage before reporting.',
      example: 'تقرير مختصر: Sulfur, BaSO4 gravimetry; B=50mg, W=30mg, factor0.1374 →22.9%. / This identifies the method and units instead of reporting an unexplained number.',
      pitfall: 'نتيجتا S الوزنية والحجمية في أمثلة الملف تخصان مثالين؛ اختلافهما لا يعني تعارض طريقتين لنفس العينة. / The examples are not replicate measurements of one sample.',
      cards: [['قبل اختيار أي عامل اسألي؟', 'What was measured, at what concentration, and in which units?'], ['قائمة تحقق حسابية؟', 'Units, blank direction, normality, aliquot, stoichiometry, plausible percentage.']],
      mcqs: [
        ['أي ربط صحيح؟', 'Which pairing is correct?', ['Dumas–N2 volume', 'Kjeldahl–AgI mass', 'Stepanow–BaSO4 mass', 'S gravimetry–TMS'], 0, 'Dumas يقيس حجم غاز النيتروجين.', 'Dumas determines nitrogen gas volume.'],
        ['عامل0.1374 يستخدم مع:', 'The factor 0.1374 applies to:', ['كتلةBaSO4 / BaSO4 mass', 'حجمHCl / HCl volume', 'حجمN2 / N2 volume', 'كتلةAgI / AgI mass'], 0, 'هو الكسر الكتلي للكبريت في الراسب.', 'It is the sulfur mass fraction of that precipitate.'],
        ['ما كتلة المقام عند تحليل aliquot؟', 'Which sample mass belongs in an aliquot calculation?', ['كتلة الجزء المحلل / Mass represented by the aliquot', 'كل الكتلة دائماً / Always total stock mass', 'كتلة الدورق / Flask mass', 'كتلة الكاشف / Reagent mass'], 0, 'يجب مطابقة الإشارة لكمية العينة التي أنتجتها.', 'The measured signal must match the sample portion that produced it.'],
        ['نسبة عنصر120% تستدعي:', 'An elemental result of 120% calls for:', ['مراجعة الحساب والقياس / Review calculation and measurement', 'قبولاً فورياً / Immediate acceptance', 'إلغاء البلانك للأبد / Never use blanks', 'إضافة100 / Add100'], 0, 'تجاوز100% غير معقول ككسر كتلي للعنصر.', 'An elemental mass fraction cannot exceed 100% for a valid sample result.'],
        ['اختلاف22.9% و5.33% في أمثلةS يعني:', 'The sulfur examples giving 22.9% and 5.33% mean:', ['مثالين بمدخلات مختلفة / Different worked inputs', 'ضرورة خطأ الطريقتين / Both necessarily wrong', 'نفس عينة مثبتة / Proven same sample', 'عدم أهمية الوحدات / Units irrelevant'], 0, 'لا ينص الملف أنهما قياسان للعينة نفسها.', 'The handout does not identify them as measurements of the same specimen.']
      ],
      essays: [
        { ar: 'ابني جدولاً ذهنياً للطرق الخمس وما يقاس في كل منها.', en: 'Build a comparison of the five analytical finishes and their measured quantities.', points: ['Dumas حجم N2', 'Kjeldahl مكافئات NH3', 'Stepanow فائض Ag+', 'S الوزني كتلة BaSO4', 'S الحجمي حجم NaOH'], answerAr: 'النيتروجين: حجم N2 في Dumas أو مكافئات الحمض التي تستهلكها NH3 في Kjeldahl. الهالوجين: فضة متبقية تعاير بـSCN. الكبريت: كتلة BaSO4 أو حجم NaOH بعد ترسيب البنزيدين. لكل نهاية عاملها ووحداتها.', answerEn: 'Dumas measures N2 volume; Kjeldahl measures ammonia acid equivalents; Stepanow measures residual silver; sulfur finishes measure BaSO4 mass or NaOH volume after benzidine-sulfate isolation.' },
        { ar: 'راجعي إجابة طالب استعمل عامل0.5603 مع حجم KSCN وكتلة بالجرام.', en: 'Audit a solution using factor 0.5603 with KSCN volume and sample mass in grams.', points: ['0.5603 خاص بـN و0.04N', 'KSCN يخص Ag الزائدة', 'الهالوجين يحتاج صافي Ag', 'عامل mg يحتاج W بالـmg', 'إعادة الحساب بالطريقة الصحيحة'], answerAr: 'هناك خطأ في نوع العامل والوحدات.0.5603 يربط حمض0.04N بالنيتروجين، وليس KSCN بالهالوجين. نعيد حساب استهلاك Ag المصحح ونختار عامل X وتركيزه ونوحد الكتلة.', answerEn: 'Both method and units are wrong. The nitrogen/0.04 N factor is unrelated to KSCN halogen back titration. Recalculate net silver consumption with the correct halogen factor, concentration and mass units.' }
      ]
    }
  ]
});
