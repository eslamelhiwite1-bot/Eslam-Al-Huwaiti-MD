import fetch from 'node-fetch';

const handler = async (m, { conn, text, usedPrefix, command }) => {
  const quotes = [
    'الماضي درس مش سجن. سيب نفسك تطير أعلى.',
    'كل يوم فرصة جديدة عشان تبقى أحسن نسخة منك.',
    'متخليش امبارح ياخد أكتر من النهاردة.',
    'انسى اللي مينفعش يتغير، وركز على اللي تقدر تعمله دلوقتي.',
    'الحياة أقصر من إنك تشيل زعل وندم.',
    'المستقبل مستني اللي عنده الشجاعة يسيب الماضي.',
    'الغلطة أحسن معلم مش عدو. اتعلم وكمّل.',
    'مش هتقدر تغير الماضي، بس تقدر تصنع المستقبل.',
    'كل ثانية فرصة تبدأ من جديد.',
    'سيب حمل الماضي واحس بالحرية الحقيقية.',
    'الحياة بتبدأ لما توقف تفكر في اللي كان المفروض يحصل.',
    'الماضي مش هو اللي بيحدد انت مين، اختياراتك النهاردة هي اللي بتحدد.',
    'متتعلقش بحكاية قديمة، اكتب حكاية جديدة أحلى.',
    'الشجاعة مش إنك متخافش، لكن إنك تمشي لقدام وانت خايف.',
    'كل واحد يستحق فرصة تانية، حتى انت.'
  ];

  const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
  
  const message = `— lupakan masa lalu —

✿ motivasi :
${randomQuote}

Ingat, kamu lebih kuat dari yang kamu pikirkan. Masa depan penuh dengan kemungkinan tak terbatas! 💪✨`;

  await conn.sendMessage(m.chat, { text: message }, { quoted: m });
};

handler.help = ['lupakan'];
handler.tags = ['fun'];
handler.command = /^lupakan$/i;
handler.limit = true;
handler.register = true;

export default handler;