import { buildStudyPack } from './buildStudyPack.js';

export const structuralPack = buildStudyPack({
  fileId: '1DrJQ1ultDsJQZcKw-KzwlMGDlizMwrDx', fileName: 'vdocuments.mx_structural-determination-of-organic-compounds-5696e8e371022.pdf', title: 'تعيين التركيب البنائي للمركبات العضوية', pageCount: 148,
  sections: [
    {
      title: 'خطة التعيين والنقاء | Strategy and purity', pages: '1–7',
      ar: 'تبدأ الخطة بالعزل والتنقية ثم فحص النقاء، ثم العناصر ونسبها والصيغة الأولية والجزيئية، وبعدها المجموعات الوظيفية والاتصال البنائي. للصلب نفحص مدى الانصهار؛ الشوائب غالباً تخفضه وتوسعه. للسائل نفحص الغليان عند ضغط معلوم. ثبات درجة فيزيائية قرينة مساعدة لا يثبت وحده النقاء المطلق أو الهوية. الصيغة الجزيئية لا تميز المتشكلات ذات الاتصال المختلف.',
      en: 'Isolate and purify before checking purity, elemental composition and formula. Then determine functional groups and connectivity using chemical and spectral evidence. Impurities often depress and broaden melting ranges; boiling data require a stated pressure. A single physical observation does not establish complete purity or unique identity.',
      example: 'C2H4O2 قد تكون حمضاً أو إسترًا؛ يلزم دليل مجموعة واتصال / molecular formula alone cannot distinguish ethanoic acid from methyl methanoate.',
      pitfall: 'لا تخلطي الصيغة الجزيئية بالصيغ البنائية. / Molecular formula does not specify connectivity.',
      cards: [['خطة التعيين؟', 'Purify → purity → elements/composition → formula → groups → spectral confirmation.'], ['الشوائب والانصهار؟', 'Often lower and broader melting range, subject to the system.']],
      mcqs: [
        ['ما البداية المناسبة لخليط مجهول؟', 'What should be done first for an unknown mixture?', ['عزل وتنقية / Isolate and purify', 'تخمين / Guess', 'إلغاء النقاء / Ignore purity', 'تسمية فقط / Name only'], 0, 'الأدلة يجب أن تخص مادة محددة.', 'The evidence must correspond to an isolated substance.'],
        ['اختبار نقاء صلب شائع؟', 'Which is a common solid-purity check?', ['مدى الانصهار / Melting range', 'حجم الدورق / Flask size', 'لون الورق / Paper colour', 'طول الاسم / Name length'], 0, 'الملف يستخدم سلوك الانصهار.', 'The lecture uses melting behaviour.'],
        ['الشوائب غالباً تجعل الانصهار:', 'Impurities often make melting:', ['أخفض وأوسع / Lower and broader', 'أعلى وحاداً دائماً / Always higher and sharp', 'مساوياً للغليان / Equal to boiling', 'صفراً / Zero'], 0, 'هذا الاتجاه المعتاد مع مراعاة الاستثناءات.', 'This is the common trend, with exceptions.'],
        ['الصيغة وحدها لا تحدد:', 'Formula alone does not establish:', ['اتصالاً فريداً / Unique connectivity', 'عدد C / C count', 'عدد O / O count', 'عدد H / H count'], 0, 'المتشكلات تتشارك الصيغة.', 'Isomers share a formula.'],
        ['عند مقارنة الغليان نحدد:', 'When comparing boiling points specify:', ['الضغط / Pressure', 'لون الكراسة / Notebook colour', 'عدد الطلاب / Student count', 'اسم الدليل فقط / Indicator name only'], 0, 'الغليان يعتمد الضغط.', 'Boiling temperature depends on pressure.']
      ],
      essays: [
        { ar: 'اشرح خطة تعيين مركب مجهول وموضع النقاء.', en: 'Describe the identification strategy and the role of purity.', points: ['عزل وتنقية', 'فحص انصهار أو غليان', 'عناصر ونسب', 'صيغة ومجموعات', 'تأكيد الاتصال بالأطياف'], answerAr: 'نفصل المادة ونفحص نقاءها حتى لا نخلط أدلة مواد متعددة. نستنتج الصيغة والمجموعات، ثم نختبر تركيباً يوافق جميع البيانات.', answerEn: 'Purification prevents combining evidence from several substances. Establish formula and groups, then test connectivity against all chemical and spectral data.' },
        { ar: 'لماذا لا تكفي C2H4O2 ودرجة غليان واحدة لإثبات الهوية؟', en: 'Why are C2H4O2 and one boiling point insufficient?', points: ['تعدد المتشكلات', 'إمكان حمض أو إستر', 'اعتماد الغليان على الضغط', 'تأثير النقاء', 'اختبارات مجموعة وأطياف مكملة'], answerAr: 'قد تتشابه الخواص أو تتأثر بالشروط. نحتاج تفاعل البيكربونات وIR وNMR مثلاً لتمييز الحمض والإستر وتأكيد البنية.', answerEn: 'Properties may overlap or depend on conditions. Bicarbonate reactivity and IR/NMR provide group and connectivity evidence beyond formula and boiling point.' }
      ]
    },
    {
      title: 'الترشيح والطرد والتبلور | Solid–liquid separation', pages: '8–20',
      ar: 'الترشيح يحجز الصلب غير الذائب بينما يمر الذائب مع الراشح. الطرد المركزي أسرع لمعلق صغير ويجمع الصلب الكثيف في القاع. إعادة التبلور تستغل اختلاف الذوبانية: إذابة في أقل مذيب ساخن مناسب ثم تبريد، فتتكون البلورات وتبقى شوائب ذائبة في المحلول الأم. التبخر البطيء مسار آخر، والاختيار يتبع ثبات المادة وخواص المذيب.',
      en: 'Filtration retains insoluble particles but passes dissolved solutes. Centrifugation rapidly separates small suspensions. Recrystallisation uses suitable solubility differences: dissolve in minimal hot solvent and cool, leaving soluble impurities in the mother liquor. Slow evaporation offers another crystallisation route.',
      example: 'Sand + salt solution → filter sand; crystallise salt from filtrate. / Filtering alone does not recover dissolved salt.',
      pitfall: 'المذاب لا يصبح راسباً لمجرد وجود ورق ترشيح. / Ordinary filtration does not remove dissolved molecules.',
      cards: [['معلق صغير ونحتاج سرعة؟', 'Centrifugation / الطرد المركزي.'], ['أساس إعادة التبلور؟', 'Solubility differences with temperature and between substance/impurities.']],
      mcqs: [
        ['الملح الذائب عند الترشيح:', 'Dissolved salt during filtration:', ['يمر في الراشح / Passes through', 'يبقى كله / All retained', 'يتسامى / Sublimes', 'يتحول لرمل / Becomes sand'], 0, 'الترشيح يحجز غير الذائب.', 'Filtration retains insoluble particles.'],
        ['فصل سريع لمعلق صغير؟', 'Which rapidly separates a small suspension?', ['Centrifugation', 'NMR', 'Dumas', 'Acetylation'], 0, 'هذا الاستخدام المذكور.', 'This is the listed use of centrifugation.'],
        ['التبلور بالتبريد يستغل:', 'Cooling crystallisation exploits:', ['تغير الذوبانية / Solubility changes', 'العدد الذري / Atomic number', 'm/z', 'δ'], 0, 'انخفاض الذوبانية يسمح بتكون البلورات.', 'Lower solubility permits crystal formation.'],
        ['السائل بعد فصل البلورات يسمى:', 'The liquid remaining after crystal isolation is:', ['Mother liquor', 'Molecular ion', 'Oxime', 'Stationary gas'], 0, 'المحلول الأم يحتفظ بمواد ذائبة.', 'Mother liquor contains remaining dissolved material.'],
        ['طريقة تبلور أخرى مذكورة؟', 'Which other crystallisation route is listed?', ['تبخر بطيء / Slow evaporation', 'تأين / Ionisation', 'صهر / Fusion', 'ديازة / Diazotisation'], 0, 'التبخر يرفع التركيز.', 'Evaporation increases concentration.']
      ],
      essays: [
        { ar: 'قارن الترشيح والطرد المركزي والتبلور.', en: 'Compare filtration, centrifugation and crystallisation.', points: ['غير الذائب بالترشيح', 'الذائب يمر', 'الطرد لفصل المعلق سريعاً', 'التبلور للذائب', 'اختيار مذيب وشروط مناسبة'], answerAr: 'الأولان لفصل المعلق، والثاني أسرع للكميات الصغيرة. التبلور يعزل مادة ذائبة باختلاف الذوبانية أو تبخر المذيب.', answerEn: 'Filtration and centrifugation separate suspensions, with centrifugation useful for rapid small-scale work. Crystallisation isolates dissolved material through solubility or concentration changes.' },
        { ar: 'صمّم فصل رمل وملح ذائب في الماء.', en: 'Design a separation of sand and dissolved salt.', points: ['الرمل غير ذائب', 'فصله بالترشيح', 'الملح في الراشح', 'تركيز وتبلور مناسب', 'جمع البلورات وتجفيفها'], answerAr: 'نرشح الرمل، ثم نستعيد الملح بتبلور من الراشح، لا بمحاولة حجزه ذائباً في ورق الترشيح.', answerEn: 'Filter the sand and recover salt by crystallising the filtrate. Ordinary filtration cannot retain dissolved salt.' }
      ]
    },
    {
      title: 'الاستخلاص والتقطير | Extraction and distillation', pages: '21–34',
      ar: 'الاستخلاص يوزع المادة بين سائلين غير ممتزجين، ثم يفصل الطور المناسب بقمع الفصل. دفعات صغيرة متكررة غالباً أكفأ من دفعة واحدة بنفس الحجم الكلي. التقطير البسيط يستعيد المتطاير من مذاب غير متطاير، والتجزيئي يفصل سوائل ممتزجة بعمود يكرر التبخر والتكثف. التفريغي يخفض حرارة الغليان، والبخاري يناسب مواد قابلة للتقطير مع البخار. موضع الطور العضوي تحدده كثافته وليس اسمه.',
      en: 'Extraction partitions solute between immiscible liquids; repeated small portions usually improve recovery. Simple distillation separates a volatile solvent from nonvolatile material, while fractionation repeatedly vaporises/condenses miscible liquids. Vacuum lowers boiling temperature; steam distillation suits appropriate steam-volatile substances. Organic phase position depends on density.',
      example: 'Aqueous product + ether → partition and combine extracts. Ethanol/water → fractionation. / Azeotropes limit complete separation by ordinary distillation.',
      pitfall: 'الطور العضوي ليس دائماً أعلى، ولا يضمن التقطير نقاءً مطلقاً. / Check density and distillation limits.',
      cards: [['دفعات استخلاص صغيرة أم واحدة؟', 'Several small portions usually improve extraction at the same total volume.'], ['وظيفة عمود التجزئة؟', 'Repeated vaporisation/condensation enriches the more volatile component.']],
      mcqs: [
        ['شرط الطورين في الاستخلاص؟', 'Which phases are needed for liquid extraction?', ['غير ممتزجين / Immiscible', 'متطابقان / Identical', 'غازان / Gases', 'صلبان / Solids'], 0, 'يجب فصلهما بعد التوزيع.', 'Two separable liquid phases are needed.'],
        ['الأكفأ غالباً بنفس الحجم الكلي؟', 'Which usually improves extraction at equal total volume?', ['دفعات صغيرة / Several small portions', 'دفعة واحدة دائماً / Always one', 'عدم الخلط / No mixing', 'ترشيح فقط / Filtration only'], 0, 'كل دفعة طازجة تعيد التوزيع.', 'Fresh solvent repeatedly re-partitions remaining solute.'],
        ['مذيب متطاير ومذاب غير متطاير يفصلان بـ:', 'A volatile solvent and nonvolatile solute can be separated by:', ['Simple distillation', 'Lucas', 'Zeisel', 'DNPH'], 0, 'المذيب يتبخر ثم يتكثف.', 'The solvent vaporises and condenses.'],
        ['دور عمود التجزئة؟', 'What does the fractionating column provide?', ['تكرار تبخر وتكثف / Repeated equilibration', 'تأين / Ionisation', 'N2', 'AgI'], 0, 'يحسن فصل المكونات.', 'It improves volatile-component separation.'],
        ['تخفيض الضغط يجعل الغليان عند:', 'Lower pressure generally gives boiling at:', ['حرارة أقل / Lower temperature', 'أعلى / Higher', 'نفسها حتماً / Always same', 'صفر مطلق / Absolute zero'], 0, 'يتحقق شرط الغليان عند حرارة أقل.', 'The boiling condition is reached at lower temperature.']
      ],
      essays: [
        { ar: 'قارن الاستخلاص والتقطير البسيط والتجزيئي والتفريغي.', en: 'Compare extraction and simple/fractional/vacuum distillation.', points: ['التوزيع للاستخلاص', 'التطاير للبسيط', 'سوائل ممتزجة للتجزيئي', 'عمود متعدد الاتزان', 'خفض الضغط لتقليل الحرارة'], answerAr: 'نختار وفق اختلاف التوزيع أو التطاير وحساسية المادة. العمود يحسن الفصل والتفريغ يقلل التسخين المطلوب.', answerEn: 'Choose by partitioning, volatility and thermal stability. Fractionation improves separation; reduced pressure lowers the required boiling temperature.' },
        { ar: 'لماذا لا نفترض الطور العضوي أعلى ولماذا نكرر الاستخلاص؟', en: 'Why identify the organic phase and repeat extraction?', points: ['الكثافة تحدد الموضع', 'اختلاف المذيبات', 'توزيع اتزاني', 'كل دفعة تسحب مزيداً', 'جمع الطور الصحيح'], answerAr: 'المذيب الأخف يعلو، وبعض المذيبات العضوية أثقل من الماء. المذيب الطازج يسحب جزءاً إضافياً في كل مرة.', answerEn: 'The less dense phase is upper, and some organic solvents exceed water density. Fresh portions remove additional solute through repeated partitioning.' }
      ]
    },
    {
      title: 'التسامي والكروماتوجرافيا | Sublimation and chromatography', pages: '35–45',
      ar: 'التسامي انتقال صلب إلى بخار دون سائل، ويجمع على سطح بارد إذا كانت الشوائب لا تتسامى. الكروماتوجرافيا تفصل باختلاف تفاعل المكونات مع طور ثابت ومتحرك. نموذج الورق في الملف يعتبر الماء المحتجز بالسليلوز ثابتاً والمذيب الجاري متحركاً. Rf نسبة مسافة مركز البقعة إلى جبهة المذيب من نفس خط البداية. يتغير بتغير الشروط ولا يعد ثابتاً مطلقاً للمادة.',
      en: 'Sublimation separates a sublimable solid and deposits it on a cold surface. Chromatography uses different interactions with stationary/mobile phases. In the lecture’s paper model, retained water is stationary. Rf is spot-centre travel divided by solvent-front travel from the same origin; compare only under matching conditions.',
      example: 'Spot3cm/front6cm → Rf0.50. / Equal Rf in different solvents does not establish identity.',
      pitfall: 'جبهة المذيب ليست ارتفاع الورقة؛ تقاس المسافتان من الأصل نفسه. / Use a common origin.',
      cards: [['ما التسامي؟', 'Solid→vapour directly, followed by deposition on cooling.'], ['قانون Rf؟', 'Spot-centre distance/solvent-front distance from the same origin.']],
      mcqs: [
        ['التسامي انتقال:', 'Sublimation is:', ['صلب لبخار / Solid to vapour', 'سائل لصلب فقط / Only freezing', 'تأين / Ionisation', 'تعادل / Neutralisation'], 0, 'لا يمر بالسائل في الانتقال المقصود.', 'The transition bypasses the liquid phase.'],
        ['الثابت في نموذج الورق؟', 'What is stationary in the paper model?', ['ماء محتجز / Retained water', 'الجبهة / Solvent front', 'هواء فقط / Air only', 'بلانك / Blank'], 0, 'الماء المرتبط بالسليلوز.', 'Water retained by cellulose is stationary.'],
        ['3cm و6cm تعطيان:', '3cm spot and6cm front give:', ['Rf0.5', 'Rf2', 'Rf3', 'Rf6'], 0, 'مسافة البقعة على مسافة الجبهة: 3/6=0.5.', 'The distance ratio is 0.5.'],
        ['هل Rf ثابت عند تغيير المذيب؟', 'Is Rf unchanged after changing solvent?', ['لا / No', 'نعم حتماً / Always', 'دائماً1 / Always1', 'دائماً0 / Always0'], 0, 'يعتمد ظروف الفصل.', 'It depends on chromatographic conditions.'],
        ['الطور المتحرك هو:', 'What is the mobile phase?', ['المذيب الجاري / Travelling solvent', 'الماء المحتجز / Retained water', 'الأصل / Origin', 'السطح البارد / Cold surface'], 0, 'ينقل المكونات.', 'It transports components.']
      ],
      essays: [
        { ar: 'اشرح التسامي ومبدأ الكروماتوجرافيا وحساب Rf.', en: 'Explain sublimation, chromatography and Rf.', points: ['صلب لبخار', 'ترسيب على بارد', 'ثابت ومتحرك', 'اختلاف التوزيع أو الامتزاز', 'نسبة المسافتين من الأصل'], answerAr: 'التسامي يفصل باختلاف قابلية التطاير من الصلب، والكروماتوجرافيا باختلاف التوزيع. Rf يصف حركة البقعة نسبة للمذيب بشروط محددة.', answerEn: 'Sublimation uses solid volatility; chromatography uses phase interactions. Rf describes relative migration under defined conditions.' },
        { ar: 'بقعتان لهما Rf0.5 في مذيبين؛ هل ثبت التطابق؟', en: 'Do equal Rf0.5 values in different solvents prove identity?', points: ['Rf نسبة', 'يتغير بالشروط', 'المذيبان مختلفان', 'الرقم غير كافٍ', 'مرجع وأدلة أخرى'], answerAr: 'لا؛ نحتاج مقارنة في نفس الشروط مع مرجع، ثم دعماً مستقلاً. تشابه نسبة الحركة ليس تعريفاً فريداً للجزيء.', answerEn: 'No. Compare with a reference under identical conditions and add independent evidence; equal migration ratios do not uniquely identify molecules.' }
      ]
    },
    {
      title: 'كشف العناصر وتصحيح الكبريت | Qualitative elemental tests', pages: '46–54',
      ar: 'الأكسدة مع CuO تعطي CO2 منC وماء منH؛ الأول يعكر ماء الجير والثاني يحول ورق كلوريد الكوبالت اللامائي إلى وردي. صهر الصوديوم يحول N إلىNaCN وS إلىNa2S وX إلىNaX. AgCl أبيض يذوب بالأمونيا، وAgBr كريمي يحتاج أمونيا مركزة، وAgI أصفر غير ذائب. تصحيح ص54: nitroprusside مع الكبريتيد يعطي لوناً بنفسجياً، وليس الراسب الأسود المطبوع؛ الأسود قد يخص PbS في اختبار آخر.',
      en: 'CuO oxidation yields CO2 from carbon and water from hydrogen. Sodium fusion yields cyanide, sulfide and halide. Silver-halide colour and ammonia solubility support identification. Correct slide54: sulfide with nitroprusside gives a violet colour, not a black precipitate. The NCERT laboratory manual supports this correction.',
      example: 'N→NaCN; S→Na2S; X→NaX. مرجع التصحيح / correction reference: https://www.ncert.nic.in/pdf/publication/sciencelaboratorymanuals/classXI/chemistry/kelm207.pdf',
      pitfall: 'تصحيح ص48: لا يشترط كل مركب عضوي H؛ مثال CCl4. / Organic compounds need not contain hydrogen.',
      cards: [['نواتج صهر الصوديوم؟', 'N→NaCN; S→Na2S; X→NaX.'], ['Nitroprusside للكبريتيد؟', 'Violet/purple colour؛ تصحيحاً للراسب الأسود المطبوع.']],
      mcqs: [
        ['N في الصهر يصبح:', 'N in sodium fusion becomes:', ['NaCN', 'Na2SO4', 'NH4Cl', 'NaX'], 0, 'السيانيد هو صورة الكشف هنا.', 'Cyanide is the nitrogen test form.'],
        ['S في الصهر يصبح:', 'S in sodium fusion becomes:', ['Na2S', 'NaCN', 'AgI', 'N2'], 0, 'الكبريتيد يتيح الكشف.', 'Sulfide permits the sulfur test.'],
        ['AgCl عادةً:', 'AgCl is normally:', ['أبيض يذوب بالأمونيا / White, ammonia-soluble', 'غاز / Gas', 'أسود دائماً / Always black', 'أصفر غير ذائب / Insoluble yellow'], 0, 'هذه صفته في الاختبار.', 'This is its characteristic test behaviour.'],
        ['استجابة الكبريتيد مع nitroprusside؟', 'What is the sulfide–nitroprusside response?', ['بنفسجي / Violet', 'راسب أسود / Black precipitate', 'مرآة فضية / Silver mirror', 'N2'], 0, 'اللون البنفسجي هو التصحيح.', 'Violet is the corrected response.'],
        ['هل كل مركب عضوي يحتوي H؟', 'Does every organic compound contain H?', ['لا؛ مثل CCl4 / No, e.g.CCl4', 'نعم بلا استثناء / Always', 'فقط الغازات / Gases only', 'فقط السوائل / Liquids only'], 0, 'العضوية لا تفرض وجودH.', 'Organic classification does not require hydrogen.']
      ],
      essays: [
        { ar: 'اشرح صور العناصر بعد الصهر واختبارات الهاليد والكبريتيد.', en: 'Explain fusion products and halide/sulfide tests.', points: ['N إلىCN−', 'S إلىS²−', 'X إلىX−', 'AgX مع مقارنة الأمونيا', 'nitroprusside بنفسجي'], answerAr: 'نحول الروابط العضوية إلى أيونات ذائبة، ثم نفحص الهاليد بفضة وأمونيا والكبريتيد بلون nitroprusside البنفسجي مع توضيح خطأ الشريحة.', answerEn: 'Convert bound elements into soluble ions, test halides with silver/ammonia and sulfide with violet nitroprusside, correcting the slide.' },
        { ar: 'فرّق بين كشف C/H وحساب نسبتيهما.', en: 'Distinguish C/H detection from percentage determination.', points: ['أكسدة CuO', 'CO2 وماء الجير', 'الماء وكلوريد الكوبالت', 'اللون دليل كيفي', 'الكمية تحتاج قياس كتل النواتج'], answerAr: 'تغير اللون يكشف الوجود، لكن النسبة تحتاج كتلة CO2 وH2O وتحويلاً ستوكيومترياً بالنسبة إلى كتلة العينة.', answerEn: 'A colour response detects presence; quantitative percentages require measured product masses and stoichiometric conversion relative to sample mass.' }
      ]
    },
    {
      title: 'الصيغة الأولية والجزيئية | Combustion and formula', pages: '55–66',
      ar: 'كتلة C=mCO2×12/44، وكتلة H=mH2O×2/18. حساب O بالفرق يصح فقط بعد حساب كل العناصر الأخرى. نحول الكتل إلى مولات، ثم نقسم على الأصغر ونضرب للوصول إلى أعداد صحيحة مناسبة. الصيغة الجزيئية مضاعف صحيح للأولية: n=M/كتلة الصيغة الأولية. لا نقسم النسب المئوية مباشرة لاستخراج عدد الذرات ولا نقرب1.5 إلى2 اعتباطاً.',
      en: 'Use carbon/water product mass fractions12/44 and2/18. Oxygen by difference requires accounting for every other element. Convert mass to moles and normalise to the smallest; scale fractional ratios to integers. Molecular formula is an integer multiple of the empirical formula determined by molecular mass.',
      example: '40.0%C,6.7%H,53.3%O →3.33:6.7:3.33→CH2O. Empirical mass30,M60→n2→C2H4O2.',
      pitfall: 'كتلة الصيغة الأولية ليست بالضرورة الكتلة الجزيئية. / Empirical and molecular masses can differ.',
      cards: [['أولية مقابل جزيئية؟', 'Simplest atom ratio versus actual molecular atom counts.'], ['كتلة C وH من الاحتراق؟', 'mC=mCO2×12/44; mH=mH2O×2/18.']],
      mcqs: [
        ['0.44gCO2 تعطي C:', '0.44gCO2 represents how much C?', ['0.12g', '0.44g', '0.32g', '0.06g'], 0, 'نضرب في الكسر الكتلي للكربون: 0.44×12/44=0.12g.', 'Apply the carbon mass fraction12/44.'],
        ['0.18gH2O تعطي H:', '0.18gH2O represents how much H?', ['0.02g', '0.18g', '0.16g', '0.09g'], 0, 'نضرب في الكسر الكتلي للهيدروجين: 0.18×2/18=0.02g.', 'Apply the hydrogen mass fraction2/18.'],
        ['الصيغة الأولية للمثال40/6.7/53.3؟', 'What is the example empirical formula?', ['CH2O', 'CHO', 'C2HO', 'CH4O'], 0, 'المولات تعطي1:2:1.', 'The mole ratio is1:2:1.'],
        ['CH2O وM60 تعطي:', 'CH2O with M60 gives:', ['C2H4O2', 'CH2O', 'C3H6O3', 'C2H6O'], 0, 'عامل المضاعفة2.', 'The multiplier is2.'],
        ['حساب O بالفرق يحتاج:', 'Oxygen by difference requires:', ['حساب بقية العناصر / Account for other elements', 'إهمال N مجهول / Ignore unknownN', 'أي ظرف / Any conditions', 'لوناً فقط / Colour only'], 0, 'الباقي قد يشمل عناصر أخرى.', 'Unaccounted mass may belong to other elements.']
      ],
      essays: [
        { ar: 'استنتج الأولية والجزيئية لمثال40/6.7/53.3 وM60.', en: 'Derive both formulas for the percentage example with M60.', points: ['افتراض100g', 'القسمة على الكتل الذرية', 'نسبة1:2:1', 'كتلة CH2O=30', 'C2H4O2'], answerAr: 'المولات3.33 و6.7 و3.33 تعطيCH2O. الكتلة60 تعطي ضعفيها، أيC2H4O2.', answerEn: 'The mole amounts give CH2O. Its empirical mass30 and molecular mass60 give C2H4O2.' },
        { ar: 'اشرح عاملي12/44 و2/18 وشرط حساب O بالفرق.', en: 'Explain factors12/44 and2/18 and oxygen-by-difference limitations.', points: ['مول CO2 يحمل C واحداً', 'كسر C هو12/44', 'الماء يحمل H اثنين', 'كسر H هو2/18', 'كل العناصر الأخرى محسوبة'], answerAr: 'العاملان كسور كتلية لنواتج معلومة الصيغة. الكتلة المتبقية تنسب للأكسجين فقط إذا لم يبق عنصر آخر غير محسوب.', answerEn: 'These are elemental mass fractions in known products. Assign the remaining mass to oxygen only after all other elements have been accounted for.' }
      ]
    },
    {
      title: 'الخواص الفيزيائية وحدودها | Physical-property evidence', pages: '67–84',
      ar: 'الذوبانية والكثافة والغليان أدلة ترجيح، لا إثبات منفرد للهوية. الروابط الهيدروجينية ترفع تماسك الكحول، وزيادة السلسلة الكارهة للماء تقلل الذوبانية غالباً. تصحيح شرح الأمينات: الثالثية لا تمنح N–H لكنها تستقبل رابطة من الماء بزوج N. الانصهار يتأثر بالتعبئة؛ لا نعمم أن كل تفرع يرفعه. كذلك كثافة أكبر من1.2 لا تثبت وحدها هالوجينات متعددة كما توحي الشريحة.',
      en: 'Physical properties support identification without uniquely proving it. Hydrogen bonding can raise alcohol boiling points; longer hydrophobic chains usually reduce water solubility. Tertiary amines lack N–H donation but accept hydrogen bonds from water. Melting depends on packing, so branching and density thresholds are not universal structural rules.',
      example: 'Ethane−88°C < methylamine−6°C < methanol65°C. تصحيح الأمينات / amine reference: https://ccea.org.uk/downloads/docs/Support/Fact%20Files%3A%20A2/2021/5.7%20Amines%20Factfile.pdf',
      pitfall: 'لا تطبقي ترتيب ذوبانية1°>2°>3° مطلقاً مع اختلاف السلسلة والتأين. / Skeleton and protonation matter.',
      cards: [['هل R3N يرتبط بالماء هيدروجينياً؟', 'Yes, as an acceptor through the nitrogen lone pair.'], ['الكحول الأطول غالباً أقل ذوباناً لماذا؟', 'A larger hydrophobic chain offsets the polarOH contribution.']],
      mcqs: [
        ['أعلى غليان في المثال؟', 'Which has the highest listed boiling point?', ['Methanol', 'Ethane', 'Methylamine', 'متساوية / Equal'], 0, 'الميثانول65°C هو الأعلى.', 'Methanol has the highest listed value.'],
        ['R3N مع الماء يستطيع:', 'R3N with water can:', ['استقبال رابطةH / Accept H bonding', 'منح N–H أصلية / Donate an original N–H', 'عدم التآثر مطلقاً / Never interact', 'تكوين AgI / Form AgI'], 0, 'زوج N يستقبل من ماء.', 'The nitrogen lone pair accepts from water.'],
        ['زيادة سلسلة كحول غالباً:', 'A longer alcohol chain usually:', ['تقلل الذوبانية / Reduces water solubility', 'تلغي OH / Removes OH', 'تولد N2 / Forms N2', 'تضمن الامتزاج / Guarantees miscibility'], 0, 'يزداد الجزء الكاره للماء.', 'The hydrophobic contribution grows.'],
        ['هل كثافة عالية تثبت وحدها هالوجينات؟', 'Does density alone prove halogens?', ['لا / No', 'نعم دائماً / Always', 'تثبت Cl فقط / Proves Cl only', 'تثبت I فقط / Proves I only'], 0, 'ليست اختبار عنصر قاطعاً.', 'It is not a definitive elemental test.'],
        ['الانصهار يتأثر بقوة بـ:', 'Melting depends strongly on:', ['التعبئة البلورية / Crystal packing', 'عدد الأوراق / Page count', 'اسم الطالب / Student name', 'حجم المعاير / Titre'], 0, 'التماثل والتعبئة مهمان.', 'Symmetry and packing matter.']
      ],
      essays: [
        { ar: 'فسّر ترتيب غليان الإيثان والميثيل أمين والميثانول.', en: 'Explain the boiling order of ethane, methylamine and methanol.', points: ['تقارب الحجم', 'الإيثان قوى تشتت', 'الأمين يكوّن روابطH', 'الكحول أكثر تماسكاً هنا', 'ترتيب−88<−6<65'], answerAr: 'قوى الإيثان أضعف، والأمين والكحول يترابطان هيدروجينياً. في هذه المقارنة الميثانول أعلى تماسكاً وغلياناً.', answerEn: 'Ethane has weak dispersion-dominated cohesion; methylamine and methanol hydrogen-bond. Methanol has the strongest cohesion in this comparison.' },
        { ar: 'صحّح أن الأمين الثالثي لا يذوب لأنه لا يرتبط بالماء هيدروجينياً.', en: 'Correct the claim that tertiary amines cannot hydrogen-bond to water.', points: ['غياب N–H', 'عدم منحها', 'وجود زوجN', 'استقبال من الماء', 'الذوبان يعتمد السلسلة والبروتنة'], answerAr: 'غياب N–H يمنع المنح لا الاستقبال. يمكن لزوج N استقبال رابطة من الماء، وقد تذوب الأمينات الثالثية الصغيرة بحسب الوسط.', answerEn: 'Lacking N–H prevents donation, not acceptance. Water can donate to the nitrogen lone pair; solubility also depends on skeleton and protonation.' }
      ]
    },
    {
      title: 'اختبارات عدم التشبع والكحولات والكربونيل | Core group tests', pages: '85–99',
      ar: 'الألكين يستهلك Br2 بالإضافة، لكن التداخلات تمنع تعميم الاختبار. الهالوبنزين قد يقاوم تحرير X− فلا ينفي AgNO3 السلبي وجود هالوجين. Lucas هوZnCl2/HCl: ثالثي سريع، ثانوي أبطأ، أولي بسيط بطيء؛ توجد استثناءات بنزيلية وأليلية. الديكرومات تؤكسد الأولي والثانوي. DNPH للألدهيد والكيتون، وTollens يميز الألدهيدات الشائعة، واليودوفورم يعطي CHI3 أصفر للكيتون الميثيلي وبعض السلائف مثل الإيثانول.',
      en: 'Alkenes consume bromine by addition, but other groups may interfere. Resistant aryl halides can fail simple conversion tests. Lucas timing helps classify ordinary alcohols, with benzylic/allylic exceptions. Dichromate oxidises common primary/secondary alcohols. DNPH screens aldehydes/ketones, Tollens supports common aldehydes, and iodoform detects methyl-ketone motifs and suitable precursors.',
      example: 'DNPH positive + Tollens negative + iodoform positive → ordinary methyl-ketone candidate. / Use the combination rather than one colour.',
      pitfall: 'CHI3 الأصفر غير AgI؛ وتشابه اللون لا يثبت نفس الراسب. / Tie observations to reagents and reactions.',
      cards: [['Lucas والأكسدة؟', 'ZnCl2/HCl timing; dichromate commonly oxidises1°/2° alcohols.'], ['DNPH وTollens وiodoform؟', 'Carbonyl screen; common aldehyde reduction; methyl-ketone motif/precursors.']],
      mcqs: [
        ['ألكين يزيل Br2 بسبب:', 'Why does an alkene consume Br2?', ['Addition', 'Sublimation', 'Distillation', 'Crystallisation'], 0, 'يضاف عبر الرابطة.', 'Bromine adds across the double bond.'],
        ['Lucas يحتوي:', 'Lucas reagent contains:', ['ZnCl2/HCl', 'AgNO3/NH3', 'BaCl2', 'KI/starch'], 0, 'هذا كاشف لوكاس.', 'This is Lucas reagent.'],
        ['DNPH موجب وحده يدعم:', 'Positive DNPH alone supports:', ['ألدهيد أو كيتون / Aldehyde or ketone', 'ألدهيد فقط / Aldehyde only', 'إستر فقط / Ester only', 'أمين ثالثي / Tertiary amine'], 0, 'كلاهما يعطي هيدرازوناً.', 'Both classes form hydrazones.'],
        ['راسب اليودوفورم؟', 'What is the iodoform precipitate?', ['CHI3', 'AgI', 'NaI', 'I2 فقط / Only'], 0, 'الناتج CHI3 وليس يوديد فضة.', 'The product is CHI3, not silver iodide.'],
        ['AgNO3 سلبي لهالوبنزين قد يعني:', 'A negative halobenzene silver test may indicate:', ['مقاومة التحويل / Resistance to conversion', 'غياب Cl حتماً / Necessarily noCl', 'وجود NH3 / Presence ofNH3', 'نقاء صفر / Zero purity'], 0, 'الاختبار يتطلب هاليداً متاحاً.', 'The test requires released halide ions.']
      ],
      essays: [
        { ar: 'صمّم تمييز ألدهيد وكيتون ميثيلي وكيتون عادي.', en: 'Design a test sequence for common aldehyde, methyl ketone and other ketone.', points: ['DNPH للكربونيل', 'Tollens للألدهيد الشائع', 'الكيتون العادي سلبي عادةً', 'iodoform للميثيل كيتون', 'تأكيد بأطياف وفحص التداخل'], answerAr: 'نبدأ DNPH ثم Tollens، ونفحص الكيتون باليودوفورم. التراكيب المرشحة تحتاج مطابقة الصيغة والأطياف، لأن بعض المختزلات تتداخل.', answerEn: 'Use DNPH, then Tollens, then iodoform on the ordinary ketone candidate. Confirm formula/spectra and account for interfering reductants.' },
        { ar: 'قارن Lucas والديكرومات واذكر قيود التصنيف.', en: 'Compare Lucas and dichromate and state classification limits.', points: ['Lucas للاستبدال والعكارة', 'ثالثي أسرع في النموذج', 'ثانوي أبطأ وأولي بسيط بطيء', 'ديكرومات للأولي والثانوي', 'استثناءات وشروط وأدلة مكملة'], answerAr: 'الاختباران يقيسان قابلية مختلفة: استبدالاً وأكسدة. نجمعهما مع البنية والشروط، ولا نحول زمن عكارة واحد إلى هوية كاملة.', answerEn: 'The tests probe substitution and oxidation respectively. Interpret both with structure and conditions rather than assigning a complete identity from turbidity time alone.' }
      ]
    },
    {
      title: 'الأحماض والمشتقات والأمينات | Acid and nitrogen-group tests', pages: '100–108',
      ar: 'الحمض مع NaHCO3 يحرر CO2 يعكر ماء الجير. الرائحة الفاكهية للإستر ليست اختبار هوية كافياً. الأميد RCONH2 مع NaOH يحرر NH3 التي تزرق ورقة حمراء رطبة؛ المستبدل قد يعطي أميناً. الأمين الأليفاتي الأولي مع حمض النيتروز قد يطلق N2، والعطري الأولي يكوّن ديازونيوم بارداً عند0–5°C ثم يزدوج مع2-naphthol إلى صبغة آزو. كلوريد الأسيل يختلف عن هالوبنزين في سهولة التحلل.',
      en: 'Acid/bicarbonate gives CO2; fruity odour alone does not prove an ester. RCONH2 releases NH3 on alkaline hydrolysis, while substituted amides can release amines. Primary aliphatic amines can evolve N2 with nitrous acid; aromatic primary amines undergo cold diazotisation and azo coupling. Acyl chlorides hydrolyse much more readily than aryl chlorides.',
      example: 'RCOOH+NaHCO3→RCOONa+CO2+H2O. RCONH2+NaOH→RCOONa+NH3. / Distinguish the gases with limewater versus moist red litmus.',
      pitfall: 'لا تعممي إطلاق NH3 على كل أميد مستبدل، ولا تخلطي CO2 وNH3. / Product identity depends on amide substitution.',
      cards: [['غاز الحمض مع البيكربونات؟', 'CO2; limewater turns milky.'], ['غاز RCONH2 مع القلوي؟', 'NH3; moist red litmus turns blue.']],
      mcqs: [
        ['غاز حمض كربوكسيلي وبيكربونات؟', 'What gas forms from acid/bicarbonate?', ['CO2', 'NH3', 'N2', 'Cl2'], 0, 'هذه استجابة البيكربونات.', 'The reaction releases carbon dioxide.'],
        ['CO2 يجعل ماء الجير:', 'CO2 makes limewater:', ['عكراً / Milky', 'أزرق / Blue', 'فضياً / Silver', 'أسود / Black'], 0, 'يترسب CaCO3 في الاختبار المعتاد.', 'The usual test forms calcium carbonate.'],
        ['NH3 تجعل الورقة الحمراء الرطبة:', 'NH3 turns moist red litmus:', ['زرقاء / Blue', 'سوداء / Black', 'فضية / Silver', 'عديمة اللون / Colourless'], 0, 'الأمونيا قاعدية.', 'Ammonia is basic.'],
        ['حرارة الديازة العطرية المذكورة؟', 'Which aromatic diazotisation temperature is listed?', ['0–5°C', '700°C', '200°C', '1000°C'], 0, 'البرودة تدعم بقاء الديازونيوم.', 'Cold conditions support diazonium persistence.'],
        ['الرائحة الفاكهية وحدها:', 'Fruity odour alone:', ['لا تثبت إسترًا بعينه / Does not prove a specific ester', 'تعطي M / GivesM', 'تثبت النقاء / Proves purity', 'تثبت كل الذرات / Proves every atom'], 0, 'يلزم دليل مكمل.', 'Complementary evidence is needed.']
      ],
      essays: [
        { ar: 'ميّز حمضاً وأميداً باختباري الغاز والمعادلات.', en: 'Distinguish an acid and suitable amide using gas tests and equations.', points: ['حمض وبيكربونات', 'CO2 وماء الجير', 'RCONH2 وNaOH', 'NH3 والورقة الرطبة', 'قيد الأميدات المستبدلة'], answerAr: 'الحمض يعطي CO2 والأميد المحدد يعطي NH3. الأول يعكر ماء الجير والثاني يزرق الورق الرطب؛ الأميدات المستبدلة قد تعطي أمينات.', answerEn: 'Acid produces CO2 and the specified amide produces NH3. Use limewater and moist litmus respectively, noting substituted-amide products.' },
        { ar: 'قارن أميناً أليفاتياً أولياً وعطرياً أولياً مع حمض النيتروز.', en: 'Compare primary aliphatic and aromatic amines with nitrous acid.', points: ['اختلاف ثبات الوسيط', 'الأليفاتي قد يطلق N2', 'العطري يداز بارداً', '0–5°C', 'ازدواج إلى آزو'], answerAr: 'وسيط الأليفاتي أقل ثباتاً فيتحلل غالباً مع N2. العطري يمكن استخدام ديازونيومه البارد في تكوين صبغة آزو.', answerEn: 'Aliphatic diazonium intermediates commonly decompose with N2 evolution. Cold aromatic diazonium salts can be coupled to azo dyes.' }
      ]
    },
    {
      title: 'مسائل نهاية الملف | Worked formula and gas problems', pages: '109–148',
      ar: 'CH2O وM60 تعطي C2H4O2؛ تفاعل البيكربونات يدعم COOH، فيتبقى CH3 وتكون CH3COOH. في احتراق CxHy نحتاج(x+y/4)O2 ونعطي xCO2. نقارن أحجام الغازات عند نفس الضغط والحرارة مع حساب تكاثف الماء. مثال15mL هيدروكربون و45mL أكسجين مستهلك و30mL CO2: x2 وy4. التشاكل الهندسي لـbut-2-ene يتطلب منع الدوران وبديلين مختلفين على كل كربون مزدوج، وليس عدم تماثل الجزيء كله كما توحي عبارة ص147.',
      en: 'Combine empirical mass and molecular mass with group evidence to identify ethanoic acid. For hydrocarbon combustion use CxHy+(x+y/4)O2→xCO2+(y/2)H2O. Gas-volume ratios require matching conditions and water-phase accounting. The15:45:30 hydrocarbon/O2/CO2 example gives C2H4. Geometric isomerism requires restricted rotation and two different substituents on each alkene carbon.',
      example: '30/15=x2;45/15=x+y/4=3 →y4→CH2=CH2. Another example: empirical C3H2NO2,mass84,M168→C6H4N2O4.',
      pitfall: 'but-2-ene قد يكون متماثل الأطراف ويظل له E/Z؛ طبقي شرط كل طرف. / Whole-molecule asymmetry is not the criterion.',
      cards: [['احتراق CxHy؟', 'CxHy+(x+y/4)O2→xCO2+(y/2)H2O.'], ['شرط E/Z؟', 'Restricted rotation and two different substituents on each double-bond carbon.']],
      mcqs: [
        ['CH2O,M60 وموجب بيكربونات يدعم:', 'CH2O,M60 and positive bicarbonate support:', ['Ethanoic acid', 'Ethanol', 'Propanone', 'Ethane'], 0, 'الصيغة والمجموعة تحددان CH3COOH هنا.', 'Formula and acid-group evidence support CH3COOH.'],
        ['15mL مركب يعطي30mL CO2؛ x؟', '15mL hydrocarbon gives30mL CO2; what is x?', ['1', '2', '3', '4'], 1, 'نسبةCO2 للمركب2.', 'The volume ratio gives x=2.'],
        ['x2 ونسبة O2 للمركب3؛ y؟', 'With x2 and O2 ratio3, what is y?', ['2', '4', '6', '8'], 1, '2+y/4=3 فيكون y4.', 'Solve2+y/4=3.'],
        ['شرط التشاكل الهندسي الصحيح؟', 'Which condition permits geometric isomerism?', ['بديلان مختلفان على كلC مزدوج / Different substituents at each end', 'بديلان متماثلان على طرف / Identical at one end', 'دوران حر / Free rotation', 'الصيغة وحدها / Formula only'], 0, 'يلزم الاختلاف مع تقييد الدوران.', 'Different substituents and restricted rotation are required.'],
        ['أولية كتلتها84 وM168 تعطي n:', 'Empirical mass84 and M168 give n:', ['1', '2', '3', '4'], 1, '168/84=2 لكل الأعداد السفلية.', 'Multiply every subscript by2.']
      ],
      essays: [
        { ar: 'حل مسألة15mL مركب و45mL O2 و30mL CO2.', en: 'Solve the15mL hydrocarbon/45mL O2/30mL CO2 problem.', points: ['معادلة الاحتراق', 'نفس T/P', 'x30/15=2', 'x+y/4=3', 'y4 والصيغة C2H4'], answerAr: 'CO2 يعطي x2، والأكسجين يعطي2+y/4=3، فتكون C2H4 أي الإيثين، مع مراعاة تكاثف الماء وشروط القياس.', answerEn: 'The CO2 ratio gives x2; the oxygen ratio gives y4. C2H4 is ethene, under matching gas conditions with condensed-water accounting.' },
        { ar: 'استنتج CH3COOH من الأولية والكتلة والبيكربونات ثم توقع IR.', en: 'Derive CH3COOH from empirical/mass/bicarbonate data and predict IR.', points: ['كتلة CH2O=30', 'n2 وC2H4O2', 'CO2 يدعم COOH', 'الباقي CH3', 'C=O وOH حمضي عريض'], answerAr: 'نضاعف الأولية، ونثبت مجموعة حمضية، ثم نكمل الذرات إلى CH3COOH. يدعمها IR بكربونيل وOH حمضية شديدة الاتساع.', answerEn: 'Double the empirical formula, assign COOH from bicarbonate, and complete the remaining CH3. Expect a carbonyl plus very broad acidOH.' }
      ]
    }
  ]
});
