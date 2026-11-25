# Printing and calibration · الطباعة والمعايرة

## Daily use

1. Enter the beneficiary, cheque date, and JOD amount. Use one numeral system per amount and up to three decimal places. For example, 100.005 prints 100 dinars and 005 fils.
2. Review the preview and Arabic wording. If you edit the wording, check the review confirmation. Changing the numeric value restores generated wording.
3. Select **Print cheque**, check the instructions, then **Open print dialog**. Choose the Brother, the verified paper size and manual feed, actual size (100%), one copy, single-sided, and disable fit, headers and footers.
4. Insert one original in the verified orientation. If the print dialog is unavailable or scales the sheet, use **Download PDF** and print at actual size in an external viewer. Check the physical result before using Reset. Downloaded documents remain wherever you save them.

## First-time calibration

Measure the original and confirm that the stock is laser-compatible. Open **Printer settings**, enter its dimensions, and start with custom size, 90° rotation and zero offsets. Match the driver and PDF page sizes. Cut ordinary paper to the measured dimensions and use **Download test print**. Print the labelled sheet using the same feed path as the original.

Check the 50 mm ruler first. If its length differs, correct driver scaling before adjusting offsets. Compare the test sheet with the original against a light. Use rotation for feed direction, global offsets for consistent displacement, then individual field adjustments. Always check the two wording lines, the J.D. and Fils cells, the signature region, and the MICR exclusion strip. A5 is an alternative only after the driver successfully feeds the cheque in that mode.

Require three consecutive aligned test sheets. Save and export the calibration JSON, record the printer, driver, feed edge/face, paper size and browser, then complete one authorized original-stock test. Repeat verification after changing the driver, paper source, browser, printer, or stock. To restore calibration, import the JSON and press **Save settings**.

## الاستخدام اليومي

1. أدخل المستفيد والتاريخ والمبلغ بالدينار باستخدام نظام أرقام واحد وحتى ثلاث منازل عشرية. مثال: ١٠٠٫٠٠٥ يعني ١٠٠ دينار و٠٠٥ فلس في خانتيهما.
2. راجع المعاينة والمبلغ كتابةً. عند تعديل النص يدوياً، أكّد مراجعته. تغيير قيمة المبلغ يعيد النص التلقائي.
3. اختر **طباعة الشيك** ثم **فتح نافذة الطباعة**. من نافذة الطباعة اختر طابعة Brother والتغذية اليدوية ومقاس الورق المعتمد. اختر الحجم الفعلي ١٠٠٪ ونسخة واحدة ووجهاً واحداً، وعطّل ملاءمة الصفحة والرؤوس والتذييلات.
4. أدخل الشيك بالاتجاه الذي اختبرته. إذا تعذّر فتح نافذة الطباعة، استخدم **تنزيل PDF**. افحص الورقة المطبوعة قبل مسح الحقول. تبقى الملفات المنزّلة في مكان حفظها.

## المعايرة

قِس الشيك وتحقق من ملاءمة ورقه لطابعة الليزر. افتح **إعدادات الطابعة** وأدخل الأبعاد. ابدأ بالمقاس المخصص ودوران ٩٠° وإزاحات صفرية. قص ورقاً عادياً بنفس الأبعاد ونزّل ملف الطباعة الاختبارية. اطبع بالمسار والإعدادات نفسيهما.

قِس خط الاختبار بطول ٥٠ مم وصحح التحجيم أولاً. طابق ورقة الاختبار مع الأصل أمام الضوء. اضبط الدوران ثم الإزاحة العامة ثم مواضع الحقول. تحقق من سطري المبلغ وخانتي الدينار والفلس ومن خلو منطقة التوقيع والشريط السفلي من الطباعة. استخدم A5 فقط بعد التأكد من قبول الطابعة للورقة بهذا الإعداد.

بعد ثلاث طبعات اختبارية متتالية صحيحة، احفظ المعايرة وصدّر ملف JSON. دوّن إعدادات الطابعة والمتصفح واتجاه تغذية الورقة، ثم نفّذ اختباراً مصرحاً به على شيك أصلي. للاستعادة، استورد الملف واحفظ الإعدادات. أعد التحقق عند تغيير الجهاز أو الورق أو برنامج التشغيل أو المتصفح.
