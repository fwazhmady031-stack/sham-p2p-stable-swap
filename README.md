# Sham P2p Stable Swap

اعملي تطبيق ويب احترافي كامل، باللغة العربية، اسمه USDT Syria.

فكرة التطبيق: سوق P2P لبيع وشراء الدولار الرقمي USDT مقابل الليرة السورية.

الصفحات المطلوبة:

1. صفحة تسجيل دخول: برقم الموبايل وكلمة سر، وزر انشاء حساب جديد.

2. الصفحة الرئيسية: في الأعلى سعر USDT اليوم مقابل الليرة السورية، وتحته زرين كبار: بيع USDT و شراء USDT، وتحته قائمة أحدث العروض.

3. صفحة عروض البيع: قائمة فيها اسم البائع، تقييمه، سعر البيع، الكمية المتاحة، طريقة الدفع (شام كاش، كاش باليد)، وزر "شراء الآن".

4. صفحة عروض الشراء: نفس الشي بس للشراء.

5. صفحة انشاء عرض جديد: المستخدم يختار بيع أو شراء، يكتب كمية USDT، وسعر الليرة، ويختار طريقة الدفع، وزر نشر العرض.

6. صفحة تفاصيل العرض: فيها معلومات البائع، وزر محادثة، وزر تأكيد التحويل، وزر الإبلاغ عن مشكلة.

7. صفحة محفظتي: فيها رصيد USDT، ورصيد الليرة، وسجل كل عملياتي السابقة، ناجحة أو قيد الانتظار.

8. صفحة تأكيد التحويل: فيها ملخص العملية، المبلغ، العمولة 0.5%، وزر تأكيد استلام المبلغ.

التصميم:

- تصميم عصري وفخم متل تطبيقات البنوك

- خلفية داكنة، لون أساسي أخضر فاتح، ولون ثانوي أبيض

- خط عربي واضح وكبير

- الموقع من اليمين لليسار RTL

- يشتغل بشكل ممتاز على الموبايل، الأزرار كبيرة وواضحة

- حط أيقونات لكل شي

الوظائف:

- كل الأزرار لازم تكون شغالة فعلا

- لما انشئ عرض جديد، يظهر فورا في قائمة العروض

- لما اضغط تأكيد التحويل، تتغير حالة العملية إلى "تمت بنجاح"

- حط بيانات تجريبية لـ 5 بائعين و 5 مشترين مشان اشوف شكل التطبيق الحقيقي

- حط حاسبة تحويل: لما اكتب 100 USDT يطلعلي كم تساوي بالليرة السورية فورا

اعمل كل شي كامل وشغال، مو بس شكل.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://sham-p2p-stable-swap.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0b01ba9a-6bec-5ce1-ba81-8b00e1309f7b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
