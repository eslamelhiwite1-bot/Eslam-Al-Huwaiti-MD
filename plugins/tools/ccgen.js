/*
Jangan Hapus Wm Bang 

*Credits Card Generator  Plugins Esm*

Ya Bgtu Lah Bisa Di Pake Jga GK tawu

*[Sumber]*
https://whatsapp.com/channel/0029Vb3u2awADTOCXVsvia28

*[Sumber Scrape]*

Gaada 
*/

import axios from 'axios';

let handler = async (m, { text, args }) => {
  let [type, jumlah] = args;

  if (!type || !jumlah) {
    return m.reply(`مثال:\nccgen Visa 5\n\nالأنواع المتاحة:\n1. Visa\n2. MasterCard\n3. American Express\n4. JCB\n\nJumlah: 5 - 20`);
  }

  let allowedTypes = ['Visa', 'MasterCard', 'American Express', 'JCB'];
  if (!allowedTypes.includes(type)) {
    return m.reply(`نوع الكارت غلط.\nاستخدم واحد من:\n${allowedTypes.join('\n')}`);
  }

  let jumlahNum = parseInt(jumlah);
  if (isNaN(jumlahNum) || jumlahNum < 5 || jumlahNum > 20) {
    return m.reply(`عدد الكروت لازم يبقى من ٥ لـ ٢٠.`);
  }

  let encodedType = encodeURIComponent(type);
  let url = `https://backend.lambdatest.com/api/dev-tools/credit-card-generator?type=${encodedType}&no-of-cards=${jumlahNum}`;

  try {
    let { data } = await axios.get(url);
    if (!Array.isArray(data) || data.length === 0) {
      return m.reply('❌ مفيش رد');
    }

    let hasil = `*Generated ${type} Credit Cards (${jumlahNum}) :*\n\n`;
    data.forEach((card, i) => {
      hasil += `*${i + 1}.* ${card.name}\n• Number : ${card.number}\n• CVV : ${card.cvv}\n• Expired : ${card.expiry}\n\n`;
    });

    m.reply(hasil.trim());
  } catch (e) {
    console.error(e);
    m.reply('خطأ، جرب تاني بعدين');
  }
};

handler.help = ['ccgen <النوع> <العدد>'];
handler.command = ['ccgen'];
handler.tags = ['tools']
export default handler;