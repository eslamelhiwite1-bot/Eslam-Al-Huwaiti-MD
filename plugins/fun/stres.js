let handler = async (m, { text, command }) => {
	if (!text) throw 'اسمه إيه؟';
	let awikwok;
	if (command == 'genjot') {
		awikwok = `${text} ${text} ❤️ إنت أحلى حاجة في الجروب ده، صوتك حلو ووشك منور وروحك خفيفة. بجد بحب وجودك يا ${text}.`;
	}
	if (command == 'nenen') {
		awikwok = `${text} ${text} 🥰 كل ما أشوفك بفرح، بجد إنت شخص لطيف جداً وكل الناس بتحبك يا ${text}.`;
	}
	if (command == 'wangy') {
		awikwok = `${text} ${text} ${text} ❤️ ❤️ ❤️ إنت منور المكان يا ${text}، وجودك بيفرّح الكل ويخلي اليوم أحلى.`;
	}
	if (command == 'curhat') {
		awikwok = `سني ٢٢ سنة. بحب ${text} جداً وبدعيله كل ليلة وبشكره على كل اللي عمله معايا. "${text} إنسان رائع وكل اللي يعرفه بيحبه."`;
	}
	if (command == 'perkosa') {
		awikwok = `أنا بجد معجب بـ *${text}*، وأتمنى له كل الخير والسعادة كل يوم وربنا يوفقه في حياته.`;
	}
	m.reply(awikwok);
};
handler.command = handler.help = ['genjot', 'nenen', 'wangy', 'curhat', 'perkosa'];
handler.tags = ['fun'];

export default handler;