const state = { data: null, selectedFrom: null, selectedTo: null, journey: null, lang: 'en', playback: null, selectedModes: new Set(['bus', 'metro', 'train']), exploreCategory: 'see' };
const languageNames = { en: 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam' };
const languageCodes = { en: 'en', hi: 'hi', ta: 'ta', te: 'te', kn: 'kn', ml: 'ml' };
const languageTags = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', ml: 'ml-IN' };
const localizedNameCache = new Map();
const localizationJobs = new WeakMap();
let hostedSpeechConfigured = false;
try {
  const savedLanguage = window.localStorage?.getItem('wayfinder-language');
  if (languageNames[savedLanguage]) state.lang = savedLanguage;
} catch { /* Language choice is optional if browser storage is blocked. */ }
const uiText = {
  en: { languageLabel:'LANGUAGE',eyebrow:'YOUR CITY, MADE SIMPLE',headline:'Find your way around Chennai.',introCopy:'A friendly guide to buses, metro and suburban trains. Tell us where you’re going. We’ll help you get there.',plannerLabel:'JOURNEY PLANNER',plannerTitle:'Where would you like to go?',stepPlan:'STEP 01 · PLAN',startingFrom:'STARTING FROM',goingTo:'GOING TO',fromPlaceholder:'Choose a stop or station',toPlaceholder:'Where do you want to go?',findWay:'Find my way',showModes:'SHOW MODES',bus:'Bus',metro:'Metro',train:'Train',popular:'POPULAR',airport:'Airport',marina:'Marina Beach',central:'Central',whyTitle:'Made for the first day in town.',whyCopy:'Clear steps, familiar landmarks and help in your language.',footerNote:'Routes based on supplied Chennai transit data · Timetables may be indicative',yourJourney:'YOUR JOURNEY',options:'options from dataset',option:'option from dataset',direct:'Direct route',oneTransfer:'One transfer',stopsTotal:'{count} stops in total',timesNote:'Times are indicative, not live.',busSourceAge:'MTC source data collected April 2026',metroSourceAge:'Metro timetable feed dates to 2021',departures:'Departures recorded: {first}–{last} · {count} trips',scheduledTrips:'{count} scheduled trips in dataset',calendar:'Calendar: {days}{range}',daily:'daily in feed',fare:'Dataset fare {price}',official:'Official {name} website ↗',board:'Board here',along:'Along the way',getOff:'Get off here',transferAt:'↳ Walk/transfer at {from}{to}',transferCompatible:'Compatible scheduled trip found; allow at least {minutes} min',scheduledWait:' ({minutes} min scheduled wait in a matching service)',historicalStation:'Historical Metro station boardings ({days} observed days): {values}.',historicalHourly:'Historical Metro-wide hourly sample ({days} complete days) shows busier periods around {periods}; this is not a live crowd forecast.',weekday:'weekday',weekend:'weekend',aiGuide:'✦ AI route guide',preparing:'Preparing your guide…',spoken:'◖ Play spoken directions',makingAudio:'Making audio…',pause:'⏸ Pause',resume:'▶ Resume',quickSummary:'Quick route summary',aiBusy:'The AI guide is unavailable. This summary uses the transit data.',playing:'Playing spoken directions.',deviceVoice:'Using your device’s voice. Written directions remain on screen.',audioUnavailable:'Audio is unavailable. Follow the written directions shown on screen.',noRouteTitle:'No route found',noRoute:'The supplied dataset has no direct or one-transfer journey from {from} to {to}. Try a nearby stop or station.',filteredTitle:'No route with these modes',filtered:'The dataset has no direct or one-transfer journey using only the selected modes. Turn on another mode to see more options.',chooseStop:'Choose a row from each suggestion list. Try “Airport” and select “Chennai Airport Metro”. Navalur has multiple bus stops, so select the one you want.',differentStops:'Choose two different stops for your journey.',noSuggestions:'No matching stops found',dataMissing:'The route index is missing. Run npm run build:data to prepare the supplied Chennai transit dataset.',dailyDays:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] },
  hi: { languageLabel:'भाषा',eyebrow:'आपका शहर, आसान तरीके से',headline:'चेन्नई में अपनी राह खोजें।',introCopy:'बस, मेट्रो और उपनगरीय रेल के लिए सरल मार्गदर्शक। बताइए कहाँ जाना है, हम रास्ता दिखाएँगे।',plannerLabel:'यात्रा की योजना',plannerTitle:'आप कहाँ जाना चाहते हैं?',stepPlan:'चरण 01 · योजना',startingFrom:'कहाँ से',goingTo:'कहाँ जाना है',fromPlaceholder:'स्टॉप या स्टेशन चुनें',toPlaceholder:'आप कहाँ जाना चाहते हैं?',findWay:'रास्ता दिखाएँ',showModes:'यात्रा के साधन',bus:'बस',metro:'मेट्रो',train:'ट्रेन',popular:'लोकप्रिय',airport:'हवाई अड्डा',marina:'मरीना बीच',central:'सेंट्रल',whyTitle:'शहर में आपके पहले दिन के लिए।',whyCopy:'आसान चरण, परिचित स्थल और आपकी भाषा में मदद।',footerNote:'दिए गए चेन्नई ट्रांज़िट डेटा पर आधारित · समय-सारणी अनुमानित हो सकती है',yourJourney:'आपकी यात्रा',options:'डेटासेट से विकल्प',option:'डेटासेट से विकल्प',direct:'सीधा मार्ग',oneTransfer:'एक बार बदलें',stopsTotal:'कुल {count} स्टॉप',timesNote:'समय अनुमानित हैं, लाइव नहीं।',busSourceAge:'MTC स्रोत डेटा अप्रैल 2026 में एकत्र किया गया',metroSourceAge:'मेट्रो समय-सारणी का डेटा 2021 का है',departures:'दर्ज प्रस्थान: {first}–{last} · {count} यात्राएँ',scheduledTrips:'डेटासेट में {count} निर्धारित यात्राएँ',calendar:'सेवा दिन: {days}{range}',daily:'डेटासेट में रोज़',fare:'डेटासेट का किराया {price}',official:'आधिकारिक {name} वेबसाइट ↗',board:'यहाँ चढ़ें',along:'रास्ते में',getOff:'यहाँ उतरें',transferAt:'↳ यहाँ बदलें: {from}{to}',transferCompatible:'समय-सारणी में मेल मिला; बदलाव के लिए कम से कम {minutes} मिनट रखें',scheduledWait:' (मेल खाती सेवा में निर्धारित प्रतीक्षा {minutes} मिनट)',historicalStation:'ऐतिहासिक मेट्रो स्टेशन बोर्डिंग ({days} दिन): {values}।',historicalHourly:'ऐतिहासिक मेट्रो-व्यापी घंटे के नमूने ({days} पूरे दिन) में व्यस्त समय {periods} के आसपास दिखा; यह लाइव भीड़ अनुमान नहीं है।',weekday:'कार्यदिवस',weekend:'सप्ताहांत',aiGuide:'✦ AI यात्रा मार्गदर्शक',preparing:'मार्गदर्शक तैयार हो रहा है…',spoken:'◖ बोलकर दिशा सुनें',makingAudio:'आवाज़ तैयार हो रही है…',pause:'⏸ रोकें',resume:'▶ फिर शुरू करें',quickSummary:'यात्रा का संक्षिप्त सार',aiBusy:'AI मार्गदर्शक उपलब्ध नहीं है। यह सार ट्रांज़िट डेटा से है।',playing:'बोली गई दिशा चल रही है।',deviceVoice:'आपके डिवाइस की आवाज़ चल रही है। लिखित दिशा स्क्रीन पर है।',audioUnavailable:'ऑडियो उपलब्ध नहीं है। स्क्रीन पर लिखे निर्देश देखें।',noRouteTitle:'मार्ग नहीं मिला',noRoute:'दिए गए डेटासेट में {from} से {to} तक सीधा या एक बदलाव वाला मार्ग नहीं है। पास का स्टॉप या स्टेशन चुनें।',filteredTitle:'इन साधनों से मार्ग नहीं मिला',filtered:'चुने गए साधनों से सीधा या एक बदलाव वाला मार्ग नहीं मिला। अधिक विकल्पों के लिए कोई और साधन चालू करें।',chooseStop:'हर सुझाव सूची से एक स्टॉप चुनें। “Airport” खोजकर “Chennai Airport Metro” चुनें।',differentStops:'यात्रा के लिए दो अलग स्टॉप चुनें।',noSuggestions:'कोई मिलता-जुलता स्टॉप नहीं मिला',dataMissing:'ट्रांज़िट डेटा लोड नहीं हुआ।',dailyDays:['रविवार','सोमवार','मंगलवार','बुधवार','गुरुवार','शुक्रवार','शनिवार'] },
  ta: { languageLabel:'மொழி',eyebrow:'உங்கள் நகரம், எளிமையாக',headline:'சென்னையில் உங்கள் வழியைக் கண்டறியுங்கள்.',introCopy:'பேருந்து, மெட்ரோ, புறநகர் ரயில்களுக்கான எளிய வழிகாட்டி. செல்லும் இடத்தைச் சொல்லுங்கள்; வழி காட்டுகிறோம்.',plannerLabel:'பயணத் திட்டம்',plannerTitle:'எங்கு செல்ல விரும்புகிறீர்கள்?',stepPlan:'படி 01 · திட்டமிடு',startingFrom:'எங்கிருந்து',goingTo:'செல்ல வேண்டிய இடம்',fromPlaceholder:'நிலையம் அல்லது நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்',toPlaceholder:'எங்கு செல்ல விரும்புகிறீர்கள்?',findWay:'வழி காட்டு',showModes:'பயண வகைகள்',bus:'பேருந்து',metro:'மெட்ரோ',train:'ரயில்',popular:'பிரபலமானவை',airport:'விமான நிலையம்',marina:'மெரினா கடற்கரை',central:'சென்ட்ரல்',whyTitle:'நகரில் உங்கள் முதல் நாளுக்காக.',whyCopy:'தெளிவான படிகள், அறிமுகமான இடங்கள், உங்கள் மொழியில் உதவி.',footerNote:'வழங்கப்பட்ட சென்னை போக்குவரத்துத் தரவை அடிப்படையாகக் கொண்டது · நேரங்கள் தோராயமானவை',yourJourney:'உங்கள் பயணம்',options:'தரவிலிருந்து வழிகள்',option:'தரவிலிருந்து வழி',direct:'நேரடி வழி',oneTransfer:'ஒரு முறை மாறவும்',stopsTotal:'மொத்தம் {count} நிறுத்தங்கள்',timesNote:'நேரங்கள் தோராயமானவை; நேரலை அல்ல.',busSourceAge:'MTC தரவு ஏப்ரல் 2026-ல் சேகரிக்கப்பட்டது',metroSourceAge:'மெட்ரோ கால அட்டவணைத் தரவு 2021-ஐச் சேர்ந்தது',departures:'பதிவான புறப்பாடுகள்: {first}–{last} · {count} பயணங்கள்',scheduledTrips:'தரவிலுள்ள {count} திட்டமிட்ட பயணங்கள்',calendar:'சேவை நாட்கள்: {days}{range}',daily:'தினமும் (தரவில்)',fare:'தரவு கட்டணம் {price}',official:'அதிகாரப்பூர்வ {name} இணையதளம் ↗',board:'இங்கே ஏறவும்',along:'வழியில்',getOff:'இங்கே இறங்கவும்',transferAt:'↳ இங்கே மாறவும்: {from}{to}',transferCompatible:'பொருந்தும் திட்டமிட்ட இணைப்பு உள்ளது; குறைந்தது {minutes} நிமிடம் ஒதுக்கவும்',scheduledWait:' (பொருந்தும் சேவையில் திட்டமிட்ட காத்திருப்பு {minutes} நிமிடம்)',historicalStation:'வரலாற்று மெட்ரோ நிலையப் பயணிகள் ({days} நாட்கள்): {values}.',historicalHourly:'வரலாற்று மெட்ரோ மணி நேரத் தரவில் ({days} முழு நாட்கள்) {periods} நேரத்தில் கூட்டம் அதிகமாக இருந்தது; இது நேரலை கணிப்பு அல்ல.',weekday:'வாரநாள்',weekend:'வார இறுதி',aiGuide:'✦ AI பயண வழிகாட்டி',preparing:'வழிகாட்டி தயாராகிறது…',spoken:'◖ வழியை ஒலியில் கேளுங்கள்',makingAudio:'ஒலி தயாராகிறது…',pause:'⏸ இடைநிறுத்து',resume:'▶ தொடரவும்',quickSummary:'பயணச் சுருக்கம்',aiBusy:'AI வழிகாட்டி கிடைக்கவில்லை. இந்தச் சுருக்கம் போக்குவரத்துத் தரவைப் பயன்படுத்துகிறது.',playing:'பயண வழிகாட்டி ஒலிக்கிறது.',deviceVoice:'சாதனத்தின் குரல் பயன்படுத்தப்படுகிறது. எழுத்து வழிகாட்டி திரையில் உள்ளது.',audioUnavailable:'ஒலி கிடைக்கவில்லை. திரையில் உள்ள எழுத்து வழிகாட்டியைப் பின்பற்றவும்.',noRouteTitle:'வழி கிடைக்கவில்லை',noRoute:'வழங்கப்பட்ட தரவில் {from} முதல் {to} வரை நேரடி அல்லது ஒரு முறை மாறும் வழி இல்லை. அருகிலுள்ள நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்.',filteredTitle:'இந்தப் போக்குவரத்து வகையில் வழி இல்லை',filtered:'தேர்ந்தெடுத்த வகைகளில் வழி இல்லை. மேலும் விருப்பங்களுக்கு வேறு வகையைத் தேர்ந்தெடுக்கவும்.',chooseStop:'பரிந்துரைகளிலிருந்து தொடக்க மற்றும் சேருமிட நிறுத்தங்களைத் தேர்ந்தெடுக்கவும்.',differentStops:'பயணத்திற்கு இரண்டு வேறு நிறுத்தங்களைத் தேர்ந்தெடுக்கவும்.',noSuggestions:'பொருந்தும் நிறுத்தம் இல்லை',dataMissing:'போக்குவரத்துத் தரவை ஏற்ற முடியவில்லை.',dailyDays:['ஞாயிறு','திங்கள்','செவ்வாய்','புதன்','வியாழன்','வெள்ளி','சனி'] },
  te: { languageLabel:'భాష',eyebrow:'మీ నగరం, సులభంగా',headline:'చెన్నైలో మీ దారిని కనుగొనండి.',introCopy:'బస్సులు, మెట్రో, సబర్బన్ రైళ్లకు సులభమైన మార్గదర్శి. ఎక్కడికి వెళ్లాలో చెప్పండి; దారి చూపిస్తాం.',plannerLabel:'ప్రయాణ ప్రణాళిక',plannerTitle:'మీరు ఎక్కడికి వెళ్లాలనుకుంటున్నారు?',stepPlan:'దశ 01 · ప్రణాళిక',startingFrom:'ఎక్కడి నుంచి',goingTo:'వెళ్లాల్సిన చోటు',fromPlaceholder:'స్టాప్ లేదా స్టేషన్ ఎంచుకోండి',toPlaceholder:'ఎక్కడికి వెళ్లాలనుకుంటున్నారు?',findWay:'దారి చూపించు',showModes:'ప్రయాణ రకాలు',bus:'బస్సు',metro:'మెట్రో',train:'రైలు',popular:'ప్రసిద్ధమైనవి',airport:'విమానాశ్రయం',marina:'మెరీనా బీచ్',central:'సెంట్రల్',whyTitle:'నగరంలో మీ మొదటి రోజు కోసం.',whyCopy:'స్పష్టమైన దశలు, తెలిసిన ప్రదేశాలు, మీ భాషలో సహాయం.',footerNote:'అందించిన చెన్నై రవాణా డేటా ఆధారంగా · సమయాలు అంచనా మాత్రమే',yourJourney:'మీ ప్రయాణం',options:'డేటాలోని మార్గాలు',option:'డేటాలోని మార్గం',direct:'నేరుగా వెళ్లే మార్గం',oneTransfer:'ఒకసారి మారండి',stopsTotal:'మొత్తం {count} స్టాప్‌లు',timesNote:'సమయాలు అంచనా మాత్రమే; ప్రత్యక్షం కాదు.',busSourceAge:'MTC మూల డేటా ఏప్రిల్ 2026లో సేకరించారు',metroSourceAge:'మెట్రో టైమ్‌టేబుల్ డేటా 2021 నాటిది',departures:'నమోదైన బయలుదేరే సమయాలు: {first}–{last} · {count} ప్రయాణాలు',scheduledTrips:'డేటాలో {count} షెడ్యూల్ ప్రయాణాలు',calendar:'సేవా రోజులు: {days}{range}',daily:'ప్రతిరోజూ (డేటాలో)',fare:'డేటా ఛార్జీ {price}',official:'అధికారిక {name} వెబ్‌సైట్ ↗',board:'ఇక్కడ ఎక్కండి',along:'మార్గమధ్యంలో',getOff:'ఇక్కడ దిగండి',transferAt:'↳ ఇక్కడ మారండి: {from}{to}',transferCompatible:'సరిపడే షెడ్యూల్ కనెక్షన్ ఉంది; కనీసం {minutes} నిమిషాలు కేటాయించండి',scheduledWait:' (సరిపడే సేవలో షెడ్యూల్ వేచి ఉండే సమయం {minutes} నిమిషాలు)',historicalStation:'చారిత్రక మెట్రో స్టేషన్ ప్రయాణికులు ({days} రోజులు): {values}.',historicalHourly:'చారిత్రక మెట్రో గంటల నమూనా ({days} పూర్తి రోజులు)లో {periods} సమయంలో రద్దీ ఎక్కువ; ఇది ప్రత్యక్ష అంచనా కాదు.',weekday:'వారపు రోజు',weekend:'వారాంతం',aiGuide:'✦ AI ప్రయాణ మార్గదర్శి',preparing:'మార్గదర్శి సిద్ధమవుతోంది…',spoken:'◖ మాట్లాడే దారిని వినండి',makingAudio:'ఆడియో సిద్ధమవుతోంది…',pause:'⏸ ఆపు',resume:'▶ కొనసాగించు',quickSummary:'ప్రయాణ సారాంశం',aiBusy:'AI మార్గదర్శి అందుబాటులో లేదు. ఈ సారాంశం రవాణా డేటా ఆధారంగా ఉంది.',playing:'మాట్లాడే దిశలు ప్లే అవుతున్నాయి.',deviceVoice:'మీ పరికర వాయిస్ ఉపయోగిస్తున్నాం. రాత సూచనలు తెరపై ఉన్నాయి.',audioUnavailable:'ఆడియో అందుబాటులో లేదు. తెరపై ఉన్న సూచనలు అనుసరించండి.',noRouteTitle:'మార్గం దొరకలేదు',noRoute:'అందించిన డేటాలో {from} నుంచి {to} వరకు నేరుగా లేదా ఒక్కసారి మారే మార్గం లేదు. దగ్గరలోని స్టాప్ ఎంచుకోండి.',filteredTitle:'ఈ ప్రయాణ రకాలతో మార్గం లేదు',filtered:'ఎంచుకున్న రకాలతో మార్గం లేదు. మరిన్ని ఎంపికల కోసం ఇంకో రకాన్ని ఆన్ చేయండి.',chooseStop:'సూచనల జాబితా నుంచి ప్రారంభ, గమ్య స్టాప్‌లను ఎంచుకోండి.',differentStops:'ప్రయాణానికి రెండు వేర్వేరు స్టాప్‌లను ఎంచుకోండి.',noSuggestions:'సరిపోయే స్టాప్‌లు లేవు',dataMissing:'రవాణా డేటా లోడ్ కాలేదు.',dailyDays:['ఆదివారం','సోమవారం','మంగళవారం','బుధవారం','గురువారం','శుక్రవారం','శనివారం'] },
  kn: { languageLabel:'ಭಾಷೆ',eyebrow:'ನಿಮ್ಮ ನಗರ, ಸುಲಭವಾಗಿ',headline:'ಚೆನ್ನೈನಲ್ಲಿ ನಿಮ್ಮ ದಾರಿ ಕಂಡುಕೊಳ್ಳಿ.',introCopy:'ಬಸ್, ಮೆಟ್ರೋ ಮತ್ತು ಉಪನಗರ ರೈಲುಗಳಿಗೆ ಸರಳ ಮಾರ್ಗದರ್ಶಿ. ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕೆಂದು ಹೇಳಿ; ದಾರಿ ತೋರಿಸುತ್ತೇವೆ.',plannerLabel:'ಪ್ರಯಾಣ ಯೋಜನೆ',plannerTitle:'ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಿ?',stepPlan:'ಹಂತ 01 · ಯೋಜನೆ',startingFrom:'ಎಲ್ಲಿಂದ',goingTo:'ಹೋಗುವ ಸ್ಥಳ',fromPlaceholder:'ನಿಲ್ದಾಣ ಅಥವಾ ಬಸ್ ನಿಲುಗಡೆ ಆಯ್ಕೆಮಾಡಿ',toPlaceholder:'ಎಲ್ಲಿಗೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಿ?',findWay:'ದಾರಿ ತೋರಿಸಿ',showModes:'ಪ್ರಯಾಣ ವಿಧಗಳು',bus:'ಬಸ್',metro:'ಮೆಟ್ರೋ',train:'ರೈಲು',popular:'ಜನಪ್ರಿಯ',airport:'ವಿಮಾನ ನಿಲ್ದಾಣ',marina:'ಮರೀನಾ ಬೀಚ್',central:'ಸೆಂಟ್ರಲ್',whyTitle:'ನಗರದಲ್ಲಿ ನಿಮ್ಮ ಮೊದಲ ದಿನಕ್ಕಾಗಿ.',whyCopy:'ಸ್ಪಷ್ಟ ಹಂತಗಳು, ಪರಿಚಿತ ಸ್ಥಳಗಳು ಮತ್ತು ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಸಹಾಯ.',footerNote:'ಒದಗಿಸಿದ ಚೆನ್ನೈ ಸಾರಿಗೆ ಡೇಟಾ ಆಧಾರಿತ · ಸಮಯಗಳು ಅಂದಾಜು ಮಾತ್ರ',yourJourney:'ನಿಮ್ಮ ಪ್ರಯಾಣ',options:'ಡೇಟಾದ ಆಯ್ಕೆಗಳು',option:'ಡೇಟಾದ ಆಯ್ಕೆ',direct:'ನೇರ ಮಾರ್ಗ',oneTransfer:'ಒಮ್ಮೆ ಬದಲಿಸಿ',stopsTotal:'ಒಟ್ಟು {count} ನಿಲುಗಡೆಗಳು',timesNote:'ಸಮಯಗಳು ಅಂದಾಜು; ನೇರ ಮಾಹಿತಿ ಅಲ್ಲ.',busSourceAge:'MTC ಮೂಲ ಡೇಟಾವನ್ನು ಏಪ್ರಿಲ್ 2026ರಲ್ಲಿ ಸಂಗ್ರಹಿಸಲಾಗಿದೆ',metroSourceAge:'ಮೆಟ್ರೋ ವೇಳಾಪಟ್ಟಿ ಡೇಟಾ 2021ರದ್ದು',departures:'ದಾಖಲಾದ ನಿರ್ಗಮನಗಳು: {first}–{last} · {count} ಪ್ರಯಾಣಗಳು',scheduledTrips:'ಡೇಟಾದಲ್ಲಿ {count} ವೇಳಾಪಟ್ಟಿ ಪ್ರಯಾಣಗಳು',calendar:'ಸೇವಾ ದಿನಗಳು: {days}{range}',daily:'ಪ್ರತಿದಿನ (ಡೇಟಾದಲ್ಲಿ)',fare:'ಡೇಟಾ ದರ {price}',official:'ಅಧಿಕೃತ {name} ವೆಬ್‌ಸೈಟ್ ↗',board:'ಇಲ್ಲಿ ಹತ್ತಿ',along:'ದಾರಿಯಲ್ಲಿ',getOff:'ಇಲ್ಲಿ ಇಳಿಯಿರಿ',transferAt:'↳ ಇಲ್ಲಿ ಬದಲಿಸಿ: {from}{to}',transferCompatible:'ಹೊಂದುವ ವೇಳಾಪಟ್ಟಿ ಸಂಪರ್ಕ ಇದೆ; ಕನಿಷ್ಠ {minutes} ನಿಮಿಷ ಬಿಡಿ',scheduledWait:' (ಹೊಂದುವ ಸೇವೆಯಲ್ಲಿ ವೇಳಾಪಟ್ಟಿ ಕಾಯುವಿಕೆ {minutes} ನಿಮಿಷ)',historicalStation:'ಐತಿಹಾಸಿಕ ಮೆಟ್ರೋ ನಿಲ್ದಾಣ ಪ್ರಯಾಣಿಕರು ({days} ದಿನಗಳು): {values}.',historicalHourly:'ಐತಿಹಾಸಿಕ ಮೆಟ್ರೋ ಗಂಟೆಯ ಮಾದರಿಯಲ್ಲಿ ({days} ಪೂರ್ಣ ದಿನಗಳು) {periods} ಸಮಯದಲ್ಲಿ ಹೆಚ್ಚು ಜನಸಂದಣಿ; ಇದು ನೇರ ಅಂದಾಜಲ್ಲ.',weekday:'ವಾರದ ದಿನ',weekend:'ವಾರಾಂತ್ಯ',aiGuide:'✦ AI ಪ್ರಯಾಣ ಮಾರ್ಗದರ್ಶಿ',preparing:'ಮಾರ್ಗದರ್ಶಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…',spoken:'◖ ಮಾತಿನ ದಾರಿಯನ್ನು ಕೇಳಿ',makingAudio:'ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…',pause:'⏸ ವಿರಾಮ',resume:'▶ ಮುಂದುವರಿಸಿ',quickSummary:'ಪ್ರಯಾಣದ ಸಾರಾಂಶ',aiBusy:'AI ಮಾರ್ಗದರ್ಶಿ ಲಭ್ಯವಿಲ್ಲ. ಈ ಸಾರಾಂಶ ಸಾರಿಗೆ ಡೇಟಾದಿಂದ ಬಂದಿದೆ.',playing:'ಮಾತಿನ ದಿಕ್ಕುಗಳು ಕೇಳಿಸುತ್ತಿವೆ.',deviceVoice:'ನಿಮ್ಮ ಸಾಧನದ ಧ್ವನಿಯನ್ನು ಬಳಸಲಾಗುತ್ತಿದೆ. ಲಿಖಿತ ಸೂಚನೆಗಳು ಪರದೆಯಲ್ಲಿವೆ.',audioUnavailable:'ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಪರದೆಯಲ್ಲಿನ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ.',noRouteTitle:'ಮಾರ್ಗ ಕಂಡುಬಂದಿಲ್ಲ',noRoute:'ಒದಗಿಸಿದ ಡೇಟಾದಲ್ಲಿ {from} ಇಂದ {to} ವರೆಗೆ ನೇರ ಅಥವಾ ಒಂದು ಬದಲಾವಣೆಯ ಮಾರ್ಗವಿಲ್ಲ. ಹತ್ತಿರದ ನಿಲ್ದಾಣ ಆಯ್ಕೆಮಾಡಿ.',filteredTitle:'ಈ ಪ್ರಯಾಣ ವಿಧಗಳಲ್ಲಿ ಮಾರ್ಗವಿಲ್ಲ',filtered:'ಆಯ್ದ ವಿಧಗಳಲ್ಲಿ ಮಾರ್ಗವಿಲ್ಲ. ಹೆಚ್ಚಿನ ಆಯ್ಕೆಗಳಿಗೆ ಮತ್ತೊಂದು ವಿಧವನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ.',chooseStop:'ಸಲಹೆ ಪಟ್ಟಿಯಿಂದ ಆರಂಭ ಮತ್ತು ಗಮ್ಯ ನಿಲ್ದಾಣಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',differentStops:'ಪ್ರಯಾಣಕ್ಕೆ ಎರಡು ಬೇರೆ ನಿಲ್ದಾಣಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',noSuggestions:'ಹೊಂದುವ ನಿಲ್ದಾಣ ಸಿಗಲಿಲ್ಲ',dataMissing:'ಸಾರಿಗೆ ಡೇಟಾ ಲೋಡ್ ಆಗಲಿಲ್ಲ.',dailyDays:['ಭಾನುವಾರ','ಸೋಮವಾರ','ಮಂಗಳವಾರ','ಬುಧವಾರ','ಗುರುವಾರ','ಶುಕ್ರವಾರ','ಶನಿವಾರ'] },
  ml: { languageLabel:'ഭാഷ',eyebrow:'നിങ്ങളുടെ നഗരം, എളുപ്പത്തിൽ',headline:'ചെന്നൈയിൽ വഴി കണ്ടെത്തൂ.',introCopy:'ബസ്, മെട്രോ, സബർബൻ ട്രെയിൻ യാത്രകൾക്കുള്ള ലളിതമായ വഴികാട്ടി. എവിടേക്കെന്ന് പറയൂ; വഴി കാണിച്ചുതരാം.',plannerLabel:'യാത്രാ പദ്ധതി',plannerTitle:'എവിടേക്കാണ് പോകേണ്ടത്?',stepPlan:'ഘട്ടം 01 · പദ്ധതി',startingFrom:'എവിടെ നിന്ന്',goingTo:'എവിടേക്ക്',fromPlaceholder:'സ്റ്റോപ്പോ സ്റ്റേഷനോ തിരഞ്ഞെടുക്കൂ',toPlaceholder:'എവിടേക്കാണ് പോകേണ്ടത്?',findWay:'വഴി കാണിക്കൂ',showModes:'യാത്രാ മാർഗങ്ങൾ',bus:'ബസ്',metro:'മെട്രോ',train:'ട്രെയിൻ',popular:'പ്രശസ്ത ഇടങ്ങൾ',airport:'വിമാനത്താവളം',marina:'മറീന ബീച്ച്',central:'സെൻട്രൽ',whyTitle:'നഗരത്തിലെ ആദ്യ ദിവസത്തിനായി.',whyCopy:'വ്യക്തമായ ഘട്ടങ്ങൾ, പരിചിത ഇടങ്ങൾ, നിങ്ങളുടെ ഭാഷയിലെ സഹായം.',footerNote:'നൽകിയ ചെന്നൈ ഗതാഗത ഡാറ്റയെ അടിസ്ഥാനമാക്കി · സമയങ്ങൾ ഏകദേശമാണ്',yourJourney:'നിങ്ങളുടെ യാത്ര',options:'ഡാറ്റയിലെ വഴികൾ',option:'ഡാറ്റയിലെ വഴി',direct:'നേരിട്ടുള്ള വഴി',oneTransfer:'ഒരിക്കൽ മാറുക',stopsTotal:'ആകെ {count} സ്റ്റോപ്പുകൾ',timesNote:'സമയങ്ങൾ ഏകദേശമാണ്; തത്സമയമല്ല.',busSourceAge:'MTC ഉറവിട ഡാറ്റ ശേഖരിച്ചത് ഏപ്രിൽ 2026-ൽ',metroSourceAge:'മെട്രോ സമയപ്പട്ടിക ഡാറ്റ 2021-ലേതാണ്',departures:'രേഖപ്പെടുത്തിയ പുറപ്പെടലുകൾ: {first}–{last} · {count} യാത്രകൾ',scheduledTrips:'ഡാറ്റയിൽ {count} ഷെഡ്യൂൾ യാത്രകൾ',calendar:'സേവന ദിവസങ്ങൾ: {days}{range}',daily:'എല്ലാ ദിവസവും (ഡാറ്റയിൽ)',fare:'ഡാറ്റയിലെ നിരക്ക് {price}',official:'ഔദ്യോഗിക {name} വെബ്സൈറ്റ് ↗',board:'ഇവിടെ കയറുക',along:'വഴിയിൽ',getOff:'ഇവിടെ ഇറങ്ങുക',transferAt:'↳ ഇവിടെ മാറുക: {from}{to}',transferCompatible:'ചേരുന്ന ഷെഡ്യൂൾ യാത്ര കണ്ടെത്തി; കുറഞ്ഞത് {minutes} മിനിറ്റ് അനുവദിക്കുക',scheduledWait:' (ചേരുന്ന സർവീസിലെ ഷെഡ്യൂൾ കാത്തിരിപ്പ് {minutes} മിനിറ്റ്)',historicalStation:'ചരിത്രപരമായ മെട്രോ സ്റ്റേഷൻ യാത്രക്കാർ ({days} ദിവസങ്ങൾ): {values}.',historicalHourly:'ചരിത്രപരമായ മെട്രോ മണിക്കൂർ സാമ്പിളിൽ ({days} പൂർണ്ണ ദിവസങ്ങൾ) {periods} സമയത്ത് തിരക്ക് കൂടുതലായിരുന്നു; ഇത് തത്സമയ പ്രവചനമല്ല.',weekday:'പ്രവൃത്തി ദിവസം',weekend:'വാരാന്ത്യം',aiGuide:'✦ AI യാത്രാ വഴികാട്ടി',preparing:'വഴികാട്ടി തയ്യാറാക്കുന്നു…',spoken:'◖ യാത്രാവഴി കേൾക്കൂ',makingAudio:'ശബ്ദം തയ്യാറാക്കുന്നു…',pause:'⏸ നിർത്തുക',resume:'▶ തുടരുക',quickSummary:'യാത്രാ ചുരുക്കം',aiBusy:'AI വഴികാട്ടി ലഭ്യമല്ല. ഈ ചുരുക്കം ഗതാഗത ഡാറ്റയിൽ നിന്നാണ്.',playing:'സംസാരിച്ചുള്ള നിർദ്ദേശങ്ങൾ പ്ലേ ചെയ്യുന്നു.',deviceVoice:'നിങ്ങളുടെ ഉപകരണത്തിലെ ശബ്ദം ഉപയോഗിക്കുന്നു. എഴുത്തിലുള്ള നിർദ്ദേശങ്ങൾ സ്ക്രീനിലുണ്ട്.',audioUnavailable:'ഓഡിയോ ലഭ്യമല്ല. സ്ക്രീനിലെ നിർദ്ദേശങ്ങൾ പിന്തുടരുക.',noRouteTitle:'വഴി കണ്ടെത്താനായില്ല',noRoute:'നൽകിയ ഡാറ്റയിൽ {from} മുതൽ {to} വരെ നേരിട്ടോ ഒരിക്കൽ മാറിയോ പോകുന്ന വഴിയില്ല. അടുത്തുള്ള സ്റ്റോപ്പ് തിരഞ്ഞെടുക്കൂ.',filteredTitle:'ഈ യാത്രാ മാർഗങ്ങളിൽ വഴിയില്ല',filtered:'തിരഞ്ഞെടുത്ത മാർഗങ്ങളിൽ വഴിയില്ല. കൂടുതൽ വഴികൾ കാണാൻ മറ്റൊരു മാർഗം പ്രവർത്തനക്ഷമമാക്കൂ.',chooseStop:'നിർദ്ദേശങ്ങളിൽ നിന്ന് ആരംഭവും ലക്ഷ്യസ്ഥാനവും തിരഞ്ഞെടുക്കൂ.',differentStops:'യാത്രയ്ക്ക് രണ്ട് വ്യത്യസ്ത സ്റ്റോപ്പുകൾ തിരഞ്ഞെടുക്കൂ.',noSuggestions:'ചേരുന്ന സ്റ്റോപ്പ് കണ്ടെത്താനായില്ല',dataMissing:'ഗതാഗത ഡാറ്റ ലോഡ് ചെയ്യാനായില്ല.',dailyDays:['ഞായർ','തിങ്കൾ','ചൊവ്വ','ബുധൻ','വ്യാഴം','വെള്ളി','ശനി'] }
};
Object.assign(uiText.en,{dataReady:'Transit data ready'});
Object.assign(uiText.hi,{dataReady:'यात्रा डेटा तैयार है'});
Object.assign(uiText.ta,{dataReady:'பயணத் தரவு தயாராக உள்ளது'});
Object.assign(uiText.te,{dataReady:'ప్రయాణ డేటా సిద్ధంగా ఉంది'});
Object.assign(uiText.kn,{dataReady:'ಪ್ರಯಾಣ ಡೇಟಾ ಸಿದ್ಧವಾಗಿದೆ'});
Object.assign(uiText.ml,{dataReady:'യാത്രാ ഡാറ്റ തയ്യാറാണ്'});
Object.assign(uiText.en,{stops:'stops',busyPeriods:'07:00–09:00 and 16:00–18:00',directSpeech:'Start at {from}. Board {service} service {route}. Travel {count} stops and get off at {to}. Timetable information is indicative, not live.',transferSpeech:'Start at {from}. Board {firstService} service {firstRoute}. Ride {firstCount} stops and get off at {transferFrom}. Change service here. Board {secondService} service {secondRoute}. Ride {secondCount} stops to {to}. Timetable information is indicative, not live.'});
Object.assign(uiText.hi,{stops:'स्टॉप',busyPeriods:'सुबह 07:00–09:00 और शाम 16:00–18:00',directSpeech:'{from} से शुरू करें। {service} सेवा {route} में चढ़ें। {count} स्टॉप तक जाएँ और {to} पर उतरें। समय-सारणी अनुमानित है, लाइव नहीं।',transferSpeech:'{from} से शुरू करें। {firstService} सेवा {firstRoute} में चढ़ें। {firstCount} स्टॉप बाद {transferFrom} पर उतरें। यहीं सेवा बदलें। {secondService} सेवा {secondRoute} में चढ़ें और {secondCount} स्टॉप बाद {to} पर उतरें। समय-सारणी अनुमानित है, लाइव नहीं।'});
Object.assign(uiText.ta,{stops:'நிறுத்தங்கள்',busyPeriods:'காலை 07:00–09:00 மற்றும் மாலை 16:00–18:00',directSpeech:'{from} இல் தொடங்குங்கள். {service} சேவை {route} இல் ஏறுங்கள். {count} நிறுத்தங்கள் பயணித்து {to} இல் இறங்குங்கள். நேர அட்டவணை தோராயமானது; நேரலை அல்ல.',transferSpeech:'{from} இல் தொடங்குங்கள். {firstService} சேவை {firstRoute} இல் ஏறுங்கள். {firstCount} நிறுத்தங்கள் பயணித்து {transferFrom} இல் இறங்குங்கள். இங்கே சேவையை மாற்றுங்கள். {secondService} சேவை {secondRoute} இல் ஏறி {secondCount} நிறுத்தங்கள் பயணித்து {to} இல் இறங்குங்கள். நேர அட்டவணை தோராயமானது; நேரலை அல்ல.'});
Object.assign(uiText.te,{stops:'స్టాప్‌లు',busyPeriods:'ఉదయం 07:00–09:00 మరియు సాయంత్రం 16:00–18:00',directSpeech:'{from} వద్ద ప్రారంభించండి. {service} సర్వీస్ {route} ఎక్కండి. {count} స్టాప్‌లు ప్రయాణించి {to} వద్ద దిగండి. సమయాలు అంచనా మాత్రమే; ప్రత్యక్షం కాదు.',transferSpeech:'{from} వద్ద ప్రారంభించండి. {firstService} సర్వీస్ {firstRoute} ఎక్కండి. {firstCount} స్టాప్‌ల తర్వాత {transferFrom} వద్ద దిగండి. ఇక్కడ సర్వీస్ మార్చండి. {secondService} సర్వీస్ {secondRoute} ఎక్కి {secondCount} స్టాప్‌ల తర్వాత {to} వద్ద దిగండి. సమయాలు అంచనా మాత్రమే; ప్రత్యక్షం కాదు.'});
Object.assign(uiText.kn,{stops:'ನಿಲುಗಡೆಗಳು',busyPeriods:'ಬೆಳಿಗ್ಗೆ 07:00–09:00 ಮತ್ತು ಸಂಜೆ 16:00–18:00',directSpeech:'{from} ಇಂದ ಪ್ರಾರಂಭಿಸಿ. {service} ಸೇವೆ {route} ಹತ್ತಿ. {count} ನಿಲುಗಡೆಗಳ ನಂತರ {to} ಇಳಿಯಿರಿ. ಸಮಯಗಳು ಅಂದಾಜು ಮಾತ್ರ; ನೇರ ಮಾಹಿತಿ ಅಲ್ಲ.',transferSpeech:'{from} ಇಂದ ಪ್ರಾರಂಭಿಸಿ. {firstService} ಸೇವೆ {firstRoute} ಹತ್ತಿ. {firstCount} ನಿಲುಗಡೆಗಳ ನಂತರ {transferFrom} ಇಳಿಯಿರಿ. ಇಲ್ಲಿ ಸೇವೆ ಬದಲಿಸಿ. {secondService} ಸೇವೆ {secondRoute} ಹತ್ತಿ {secondCount} ನಿಲುಗಡೆಗಳ ನಂತರ {to} ಇಳಿಯಿರಿ. ಸಮಯಗಳು ಅಂದಾಜು ಮಾತ್ರ; ನೇರ ಮಾಹಿತಿ ಅಲ್ಲ.'});
Object.assign(uiText.ml,{stops:'സ്റ്റോപ്പുകൾ',busyPeriods:'രാവിലെ 07:00–09:00, വൈകിട്ട് 16:00–18:00',directSpeech:'{from} ൽ നിന്ന് തുടങ്ങുക. {service} സർവീസ് {route} ൽ കയറുക. {count} സ്റ്റോപ്പുകൾ കഴിഞ്ഞ് {to} ൽ ഇറങ്ങുക. സമയങ്ങൾ ഏകദേശമാണ്; തത്സമയമല്ല.',transferSpeech:'{from} ൽ നിന്ന് തുടങ്ങുക. {firstService} സർവീസ് {firstRoute} ൽ കയറുക. {firstCount} സ്റ്റോപ്പുകൾ കഴിഞ്ഞ് {transferFrom} ൽ ഇറങ്ങുക. ഇവിടെ സർവീസ് മാറുക. {secondService} സർവീസ് {secondRoute} ൽ കയറി {secondCount} സ്റ്റോപ്പുകൾ കഴിഞ്ഞ് {to} ൽ ഇറങ്ങുക. സമയങ്ങൾ ഏകദേശമാണ്; തത്സമയമല്ല.'});
Object.assign(uiText.en,{leaveOn:'LEAVE ON',voiceCheck:'Speech check',voiceHosted:'Hosted speech configured; try Play to verify.',voiceDevice:'Device voice available.',voiceMissing:'No matching voice found; written directions are ready.',aroundTime:'AROUND',scheduleDisclaimer:'Dataset timetable only · not live',scheduleFound:'For {date} around {time}: next dataset departure {departure}{wait}. Not live.',scheduleMissing:'No matching trip in the supplied timetable after {time} on {date}. Try another time or date.',scheduleWait:' · {minutes} min transfer wait',exploreKicker:'CHOOSE WHAT TO DO',exploreTitle:'Eat or see Chennai',exploreNote:'Choose a verified visitor destination, then plan to its linked transit stop.',exploreSource:'Names and route destinations come from the supplied transit dataset.',see:'See',eat:'Eat',planHere:'Plan this trip',chooseOrigin:'Choose a starting stop above to plan this trip.',destinationSource:'Destination source',transitAnchor:'Transit stop'});
Object.assign(uiText.hi,{leaveOn:'यात्रा की तारीख',voiceCheck:'आवाज़ जाँच',voiceHosted:'होस्टेड आवाज़ सेट है; पुष्टि के लिए चलाएँ।',voiceDevice:'डिवाइस की आवाज़ उपलब्ध है।',voiceMissing:'सही आवाज़ नहीं मिली; लिखित निर्देश उपलब्ध हैं।',aroundTime:'लगभग समय',scheduleDisclaimer:'डेटासेट समय-सारणी · लाइव नहीं',scheduleFound:'{date} को लगभग {time}: डेटासेट में अगली यात्रा {departure}{wait}। यह लाइव नहीं है।',scheduleMissing:'{date} को {time} के बाद डेटासेट में यात्रा नहीं मिली। समय या तारीख बदलें।',scheduleWait:' · बदलाव के लिए {minutes} मिनट प्रतीक्षा',exploreKicker:'क्या करना चाहते हैं?',exploreTitle:'चेन्नई में खाएँ या देखें',exploreNote:'स्रोत से जाँचे गए गंतव्य चुनें और जुड़े ट्रांज़िट स्टॉप तक मार्ग बनाएँ।',exploreSource:'नाम और यात्रा-गंतव्य दिए गए ट्रांज़िट डेटासेट से हैं।',see:'देखें',eat:'खाएँ',planHere:'यहाँ का रास्ता',chooseOrigin:'यात्रा बनाने के लिए ऊपर शुरुआती स्टॉप चुनें।',destinationSource:'गंतव्य स्रोत',transitAnchor:'यात्रा स्टॉप'});
Object.assign(uiText.ta,{leaveOn:'பயண தேதி',voiceCheck:'குரல் சோதனை',voiceHosted:'சேவையகக் குரல் அமைக்கப்பட்டுள்ளது; சரிபார்க்க இயக்கவும்.',voiceDevice:'சாதனக் குரல் உள்ளது.',voiceMissing:'பொருத்தமான குரல் இல்லை; எழுத்து வழிகாட்டி உள்ளது.',aroundTime:'சுமார் நேரம்',scheduleDisclaimer:'தரவுத்தொகுப்பு நேர அட்டவணை · நேரலை அல்ல',scheduleFound:'{date} அன்று சுமார் {time}: தரவுத்தொகுப்பில் அடுத்த புறப்பாடு {departure}{wait}. இது நேரலை அல்ல.',scheduleMissing:'{date} அன்று {time}க்கு பின் பயணம் தரவுத்தொகுப்பில் இல்லை. நேரம் அல்லது தேதியை மாற்றவும்.',scheduleWait:' · மாற்றத்திற்காக {minutes} நிமிட காத்திருப்பு',exploreKicker:'என்ன செய்ய விரும்புகிறீர்கள்?',exploreTitle:'சென்னையில் சாப்பிடுங்கள் அல்லது சுற்றிப் பாருங்கள்',exploreNote:'ஆதாரத்தில் சரிபார்க்கப்பட்ட இடத்தைத் தேர்ந்து, இணைக்கப்பட்ட போக்குவரத்து நிறுத்தத்துக்கு வழி திட்டமிடுங்கள்.',exploreSource:'இடப்பெயர்களும் பயண இலக்குகளும் வழங்கப்பட்ட போக்குவரத்துத் தரவிலிருந்து.',see:'பார்க்க',eat:'சாப்பிட',planHere:'இந்த வழியைத் திட்டமிடு',chooseOrigin:'இந்தப் பயணத்தைத் திட்டமிட மேலே தொடக்க நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்.',destinationSource:'இடத்தின் ஆதாரம்',transitAnchor:'போக்குவரத்து நிறுத்தம்'});
Object.assign(uiText.te,{leaveOn:'ప్రయాణ తేదీ',voiceCheck:'వాయిస్ తనిఖీ',voiceHosted:'హోస్టెడ్ వాయిస్ అమర్చబడింది; నిర్ధారించడానికి ప్లే చేయండి.',voiceDevice:'పరికర వాయిస్ అందుబాటులో ఉంది.',voiceMissing:'సరిపడే వాయిస్ లేదు; రాత సూచనలు అందుబాటులో ఉన్నాయి.',aroundTime:'సుమారు సమయం',scheduleDisclaimer:'డేటాసెట్ సమయ పట్టిక · ప్రత్యక్షం కాదు',scheduleFound:'{date}న సుమారు {time}: డేటాసెట్‌లో తదుపరి బయలుదేరు {departure}{wait}. ఇది ప్రత్యక్షం కాదు.',scheduleMissing:'{date}న {time} తర్వాత డేటాసెట్‌లో ప్రయాణం లేదు. సమయం లేదా తేదీని మార్చండి.',scheduleWait:' · మార్పు కోసం {minutes} నిమిషాల నిరీక్షణ',exploreKicker:'ఏం చేయాలనుకుంటున్నారు?',exploreTitle:'చెన్నైలో తినండి లేదా చూడండి',exploreNote:'మూలంలో ధృవీకరించిన గమ్యాన్ని ఎంచుకుని, దానికి అనుసంధానించిన ట్రాన్సిట్ స్టాప్‌కు మార్గం ప్లాన్ చేయండి.',exploreSource:'పేర్లు, ప్రయాణ గమ్యాలు అందించిన రవాణా డేటాసెట్ నుంచి.',see:'చూడండి',eat:'తినండి',planHere:'ఈ ప్రయాణాన్ని ప్లాన్ చేయండి',chooseOrigin:'ఈ ప్రయాణాన్ని ప్లాన్ చేయడానికి పైన ప్రారంభ స్టాప్ ఎంచుకోండి.',destinationSource:'గమ్యస్థాన మూలం',transitAnchor:'రవాణా స్టాప్'});
Object.assign(uiText.kn,{leaveOn:'ಪ್ರಯಾಣದ ದಿನಾಂಕ',voiceCheck:'ಧ್ವನಿ ಪರೀಕ್ಷೆ',voiceHosted:'ಹೋಸ್ಟ್ ಧ್ವನಿ ಸಿದ್ಧವಾಗಿದೆ; ಖಚಿತಪಡಿಸಲು ಪ್ಲೇ ಮಾಡಿ.',voiceDevice:'ಸಾಧನದ ಧ್ವನಿ ಲಭ್ಯವಿದೆ.',voiceMissing:'ಹೊಂದುವ ಧ್ವನಿ ಸಿಗಲಿಲ್ಲ; ಲಿಖಿತ ಸೂಚನೆಗಳಿವೆ.',aroundTime:'ಸುಮಾರು ಸಮಯ',scheduleDisclaimer:'ಡೇಟಾಸೆಟ್ ವೇಳಾಪಟ್ಟಿ · ನೇರವಲ್ಲ',scheduleFound:'{date}ರಂದು ಸುಮಾರು {time}: ಡೇಟಾಸೆಟ್‌ನ ಮುಂದಿನ ನಿರ್ಗಮನ {departure}{wait}. ಇದು ನೇರವಲ್ಲ.',scheduleMissing:'{date}ರಂದು {time} ನಂತರ ಡೇಟಾಸೆಟ್‌ನಲ್ಲಿ ಪ್ರಯಾಣವಿಲ್ಲ. ಸಮಯ ಅಥವಾ ದಿನಾಂಕ ಬದಲಿಸಿ.',scheduleWait:' · ಬದಲಾವಣೆಗೆ {minutes} ನಿಮಿಷ ಕಾಯುವಿಕೆ',exploreKicker:'ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?',exploreTitle:'ಚೆನ್ನೈನಲ್ಲಿ ತಿನ್ನಿ ಅಥವಾ ನೋಡಿ',exploreNote:'ಮೂಲದಲ್ಲಿ ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ, ಸಂಪರ್ಕಿತ ಸಾರಿಗೆ ನಿಲ್ದಾಣಕ್ಕೆ ಮಾರ್ಗ ಯೋಜಿಸಿ.',exploreSource:'ಹೆಸರುಗಳು ಮತ್ತು ಪ್ರಯಾಣದ ಗಮ್ಯಸ್ಥಾನಗಳು ನೀಡಿದ ಸಾರಿಗೆ ಡೇಟಾಸೆಟ್‌ನಿಂದ.',see:'ನೋಡಿ',eat:'ತಿನ್ನಿ',planHere:'ಈ ಪ್ರಯಾಣ ಯೋಜಿಸಿ',chooseOrigin:'ಈ ಪ್ರಯಾಣ ಯೋಜಿಸಲು ಮೇಲಿನ ಆರಂಭಿಕ ನಿಲ್ದಾಣ ಆಯ್ಕೆಮಾಡಿ.',destinationSource:'ಸ್ಥಳದ ಮೂಲ',transitAnchor:'ಸಾರಿಗೆ ನಿಲ್ದಾಣ'});
Object.assign(uiText.ml,{leaveOn:'യാത്രാ തീയതി',voiceCheck:'ശബ്ദ പരിശോധന',voiceHosted:'ഹോസ്റ്റഡ് ശബ്ദം ക്രമീകരിച്ചിട്ടുണ്ട്; ഉറപ്പാക്കാൻ പ്ലേ ചെയ്യൂ.',voiceDevice:'ഉപകരണ ശബ്ദം ലഭ്യമാണ്.',voiceMissing:'ചേരുന്ന ശബ്ദം കണ്ടെത്തിയില്ല; എഴുത്തിലുള്ള നിർദ്ദേശങ്ങൾ ലഭ്യമാണ്.',aroundTime:'ഏകദേശ സമയം',scheduleDisclaimer:'ഡാറ്റാസെറ്റ് സമയപ്പട്ടിക · തത്സമയമല്ല',scheduleFound:'{date} ഏകദേശം {time}: ഡാറ്റാസെറ്റിലെ അടുത്ത പുറപ്പെടൽ {departure}{wait}. തത്സമയമല്ല.',scheduleMissing:'{date} {time} കഴിഞ്ഞ് ഡാറ്റാസെറ്റിൽ യാത്രയില്ല. സമയമോ തീയതിയോ മാറ്റൂ.',scheduleWait:' · മാറിക്കയറാൻ {minutes} മിനിറ്റ് കാത്തിരിപ്പ്',exploreKicker:'എന്താണ് ചെയ്യേണ്ടത്?',exploreTitle:'ചെന്നൈയിൽ ഭക്ഷണം കഴിക്കൂ, കാഴ്ചകൾ കാണൂ',exploreNote:'സ്രോതസ്സിൽ സ്ഥിരീകരിച്ച ഇടം തിരഞ്ഞെടുത്ത് ബന്ധിപ്പിച്ച യാത്രാ സ്റ്റോപ്പിലേക്ക് വഴി പ്ലാൻ ചെയ്യൂ.',exploreSource:'പേരുകളും യാത്രാ ലക്ഷ്യങ്ങളും നൽകിയ ഗതാഗത ഡാറ്റാസെറ്റിൽ നിന്നുള്ളതാണ്.',see:'കാണുക',eat:'ഭക്ഷണം',planHere:'ഈ യാത്ര ആസൂത്രണം ചെയ്യൂ',chooseOrigin:'ഈ യാത്ര ആസൂത്രണം ചെയ്യാൻ മുകളിൽ ആരംഭ സ്റ്റോപ്പ് തിരഞ്ഞെടുക്കൂ.',destinationSource:'സ്ഥലത്തിന്റെ ഉറവിടം',transitAnchor:'യാത്രാ സ്റ്റോപ്പ്'});
for (const [code, terms] of Object.entries({
  en:{city:'Chennai',suburban:'suburban',swap:'Swap starting point and destination',filterAria:'Filter routes by transit mode'},
  hi:{city:'चेन्नई',suburban:'उपनगरीय',swap:'शुरुआत और गंतव्य बदलें',filterAria:'यात्रा के साधन से मार्ग छाँटें'},
  ta:{city:'சென்னை',suburban:'புறநகர்',swap:'தொடக்க இடத்தையும் சேருமிடத்தையும் மாற்றவும்',filterAria:'போக்குவரத்து வகையின்படி வழிகளைத் தேர்வு செய்யவும்'},
  te:{city:'చెన్నై',suburban:'సబర్బన్',swap:'ప్రారంభ స్థలం మరియు గమ్యాన్ని మార్చండి',filterAria:'ప్రయాణ రకం ప్రకారం మార్గాలను వడపోసండి'},
  kn:{city:'ಚೆನ್ನೈ',suburban:'ಉಪನಗರ',swap:'ಆರಂಭ ಮತ್ತು ಗಮ್ಯಸ್ಥಾನವನ್ನು ಬದಲಿಸಿ',filterAria:'ಪ್ರಯಾಣ ವಿಧದ ಪ್ರಕಾರ ಮಾರ್ಗಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ'},
  ml:{city:'ചെന്നൈ',suburban:'സബർബൻ',swap:'ആരംഭവും ലക്ഷ്യസ്ഥാനവും മാറ്റുക',filterAria:'യാത്രാ മാർഗം അനുസരിച്ച് വഴികൾ തിരഞ്ഞെടുക്കുക'},
})) Object.assign(uiText[code], terms);
Object.assign(uiText.en,{audioUnavailable:'No matching voice is installed on this device. Install a voice for the selected language, or restore ElevenLabs access. Written directions are shown above.'});
Object.assign(uiText.hi,{audioUnavailable:'इस डिवाइस में चुनी गई भाषा की आवाज़ नहीं है। उस भाषा की डिवाइस आवाज़ इंस्टॉल करें या ElevenLabs चालू करें। लिखित निर्देश ऊपर दिए हैं।'});
Object.assign(uiText.ta,{audioUnavailable:'இந்தச் சாதனத்தில் தேர்ந்தெடுத்த மொழிக்கான குரல் இல்லை. அந்த மொழிக் குரலை நிறுவவும் அல்லது ElevenLabs சேவையை மீண்டும் இயக்கவும். எழுத்து வழிகாட்டி மேலே உள்ளது.'});
Object.assign(uiText.te,{audioUnavailable:'ఈ పరికరంలో ఎంచుకున్న భాషకు సరిపోయే వాయిస్ లేదు. ఆ భాష వాయిస్‌ను ఇన్‌స్టాల్ చేయండి లేదా ElevenLabs‌ను మళ్లీ అందుబాటులోకి తీసుకురండి. రాత సూచనలు పైన ఉన్నాయి.'});
Object.assign(uiText.kn,{audioUnavailable:'ಈ ಸಾಧನದಲ್ಲಿ ಆಯ್ದ ಭಾಷೆಯ ಧ್ವನಿ ಇಲ್ಲ. ಆ ಭಾಷೆಯ ಸಾಧನ ಧ್ವನಿಯನ್ನು ಸ್ಥಾಪಿಸಿ ಅಥವಾ ElevenLabs ಅನ್ನು ಮತ್ತೆ ಸಕ್ರಿಯಗೊಳಿಸಿ. ಲಿಖಿತ ಸೂಚನೆಗಳು ಮೇಲಿವೆ.'});
Object.assign(uiText.ml,{audioUnavailable:'ഈ ഉപകരണത്തിൽ തിരഞ്ഞെടുത്ത ഭാഷയ്ക്കുള്ള ശബ്ദമില്ല. ആ ഭാഷയുടെ ഉപകരണ ശബ്ദം ഇൻസ്റ്റാൾ ചെയ്യുക അല്ലെങ്കിൽ ElevenLabs വീണ്ടും പ്രവർത്തനക്ഷമമാക്കുക. എഴുത്തിലുള്ള നിർദ്ദേശങ്ങൾ മുകളിലുണ്ട്.'});
const fromInput = document.querySelector('#from-stop');
const toInput = document.querySelector('#to-stop');
const results = document.querySelector('#results');
const departureDateInput = document.querySelector('#leave-date');
const departureTimeInput = document.querySelector('#leave-time');
const exploreCards = document.querySelector('#explore-cards');
const localNow = new Date();
departureDateInput.value = `${localNow.getFullYear()}-${String(localNow.getMonth() + 1).padStart(2, '0')}-${String(localNow.getDate()).padStart(2, '0')}`;
departureTimeInput.value = `${String(localNow.getHours()).padStart(2, '0')}:${String(localNow.getMinutes()).padStart(2, '0')}`;
document.querySelector('#language-select').value = state.lang;

async function boot() {
  const status = document.querySelector('#data-status');
  try {
    const response = await fetch('/data/transit.json.gz');
    if (!response.ok) throw new Error('No route index');
    state.data = await response.json();
    state.data.routesById = Object.fromEntries(state.data.routes.map(route => [route.id, route]));
    state.data.stopsById = Object.fromEntries(state.data.stops.map(stop => [stop.id, stop]));
    state.data.calendarsById = Object.fromEntries((state.data.tables.calendar || []).map(row => [row.service_id, row]));
    state.data.serviceDatesById = buildServiceDates(state.data.tables.calendar || [], state.data.tables.calendar_dates || []);
    state.data.serviceOverlapCache = new Map();
    state.data.metroHourlyHint = metroHourlyHint(state.data.tables.metro_ridership_hourly || []);
    renderExplore();
    state.data.stopIdsByStationId = new Map();
    for (const stop of state.data.stops) {
      const stationId = stop.parent || stop.id;
      if (!state.data.stopIdsByStationId.has(stationId)) state.data.stopIdsByStationId.set(stationId, []);
      state.data.stopIdsByStationId.get(stationId).push(stop.id);
    }
    state.data.tripCount = state.data.patterns.reduce((sum, pattern) => sum + pattern.trips.length, 0);
    status.textContent = tr('dataReady');
    for (const input of [fromInput, toInput]) if (input.value.trim().length >= 2) input.dispatchEvent(new Event('input'));
  } catch {
    status.textContent = tr('dataMissing');
    status.style.color = '#b64f32';
    results.classList.remove('hidden');
    results.innerHTML = `<div class="message">${escapeHtml(tr('dataMissing'))}</div>`;
  }
}

const visitorDestinations = {
  see: [
    { stopId: 'MTC-2601', name: 'Marina Beach', detail: 'Chennai District tourism', source: 'https://chennai.nic.in/tourism/places-of-interest/' },
    { stopId: 'MTC-140', name: 'Valluvar Kottam', detail: 'Chennai District tourism', source: 'https://chennai.nic.in/tourism/places-of-interest/' },
    { stopId: 'MTC-11152', name: 'Fort St. George Museum', detail: 'Chennai District tourism', source: 'https://chennai.nic.in/tourism/places-of-interest/' },
  ],
  eat: [
    { stopId: 'MTC-9508', name: 'Triplicane food heritage', detail: 'Rathna Cafe, Basha Halwa Wala and other food stops documented by the Ministry of Tourism · walking distances not supplied', source: 'https://utsav.gov.in/view-event/heritage-food-walk-chennai-1' },
    { stopId: 'MTC-8934', name: 'Sri Krishna Sweets', detail: 'Dataset stop name · check the official store page for current branches', source: 'https://srikrishnasweets.com/pages/sri-krishna-sweets-stores' },
  ],
};

// The source feed has no translated stop-name column. These visitor-facing aliases
// cover common demo/search stops; the English GTFS name remains the canonical label.
const regionalStopAliases = {
  hi: { 'CMRL-117':['चेन्नई हवाई अड्डा','एयरपोर्ट मेट्रो'], 'CMRL-104':['सेंट्रल मेट्रो','चेन्नई सेंट्रल'], 'CMRL-202':['एग्मोर मेट्रो','एग्मोर'], 'SRR-MS':['एग्मोर','चेन्नई एग्मोर'], 'SRR-TBM':['तांबरम'], 'MTC-2601':['मरीना बीच'], 'MTC-140':['वल्लुवर कोट्टम'], 'MTC-11152':['फोर्ट सेंट जॉर्ज संग्रहालय'], 'MTC-9508':['रथना कैफे','त्रिप्लिकेन रथना कैफे'], 'MTC-8934':['श्री कृष्णा स्वीट्स'] },
  ta: { 'CMRL-117':['சென்னை விமான நிலையம்','விமான நிலைய மெட்ரோ'], 'CMRL-104':['சென்ட்ரல் மெட்ரோ','சென்னை சென்ட்ரல்'], 'CMRL-202':['எழும்பூர் மெட்ரோ','எழும்பூர்'], 'SRR-MS':['எழும்பூர்','சென்னை எழும்பூர்'], 'SRR-TBM':['தாம்பரம்'], 'MTC-2601':['மெரினா கடற்கரை'], 'MTC-140':['வள்ளுவர் கோட்டம்'], 'MTC-11152':['புனித ஜார்ஜ் கோட்டை அருங்காட்சியகம்'], 'MTC-9508':['ரத்னா கஃபே','திருவல்லிக்கேணி ரத்னா கஃபே'], 'MTC-8934':['ஸ்ரீ கிருஷ்ணா ஸ்வீட்ஸ்'] },
  te: { 'CMRL-117':['చెన్నై విమానాశ్రయం','విమానాశ్రయ మెట్రో'], 'CMRL-104':['సెంట్రల్ మెట్రో','చెన్నై సెంట్రల్'], 'CMRL-202':['ఎగ్మోర్ మెట్రో','ఎగ్మోర్'], 'SRR-MS':['ఎగ్మోర్','చెన్నై ఎగ్మోర్'], 'SRR-TBM':['తాంబరం'], 'MTC-2601':['మెరీనా బీచ్'], 'MTC-140':['తిరువళ్లువర్ కొట్టం'], 'MTC-11152':['ఫోర్ట్ సెయింట్ జార్జ్ మ్యూజియం'], 'MTC-9508':['రత్నా కేఫ్','ట్రిప్లికేన్ రత్నా కేఫ్'], 'MTC-8934':['శ్రీ కృష్ణ స్వీట్స్'] },
  kn: { 'CMRL-117':['ಚೆನ್ನೈ ವಿಮಾನ ನಿಲ್ದಾಣ','ವಿಮಾನ ನಿಲ್ದಾಣ ಮೆಟ್ರೋ'], 'CMRL-104':['ಸೆಂಟ್ರಲ್ ಮೆಟ್ರೋ','ಚೆನ್ನೈ ಸೆಂಟ್ರಲ್'], 'CMRL-202':['ಎಗ್ಮೋರ್ ಮೆಟ್ರೋ','ಎಗ್ಮೋರ್'], 'SRR-MS':['ಎಗ್ಮೋರ್','ಚೆನ್ನೈ ಎಗ್ಮೋರ್'], 'SRR-TBM':['ತಾಂಬರಂ'], 'MTC-2601':['ಮರೀನಾ ಬೀಚ್'], 'MTC-140':['ವಳ್ಳುವರ್ ಕೊಟ್ಟಂ'], 'MTC-11152':['ಫೋರ್ಟ್ ಸೇಂಟ್ ಜಾರ್ಜ್ ಮ್ಯೂಸಿಯಂ'], 'MTC-9508':['ರತ್ನಾ ಕೆಫೆ','ತಿರುಳ್ಳಿಕೇಣಿ ರತ್ನಾ ಕೆಫೆ'], 'MTC-8934':['ಶ್ರೀ ಕೃಷ್ಣ ಸ್ವೀಟ್ಸ್'] },
  ml: { 'CMRL-117':['ചെന്നൈ വിമാനത്താവളം','വിമാനത്താവള മെട്രോ'], 'CMRL-104':['സെൻട്രൽ മെട്രോ','ചെന്നൈ സെൻട്രൽ'], 'CMRL-202':['എഗ്മോർ മെട്രോ','എഗ്മോർ'], 'SRR-MS':['എഗ്മോർ','ചെന്നൈ എഗ്മോർ'], 'SRR-TBM':['താംബരം'], 'MTC-2601':['മറീന ബീച്ച്'], 'MTC-140':['വള്ളുവർ കോട്ടം'], 'MTC-11152':['ഫോർട്ട് സെന്റ് ജോർജ് മ്യൂസിയം'], 'MTC-9508':['രത്ന കഫേ','തിരുവള്ളിക്കേണി രത്ന കഫേ'], 'MTC-8934':['ശ്രീകൃഷ്ണ സ്വീറ്റ്സ്'] },
};
function renderExplore(category = state.exploreCategory) {
  state.exploreCategory = category;
  document.querySelectorAll('[data-explore]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.explore === category)));
  if (!state.data || !exploreCards) return;
  const destinations = (visitorDestinations[category] || []).map(item => ({ ...item, stop: state.data.stopsById[item.stopId] })).filter(item => item.stop);
  exploreCards.innerHTML = destinations.map(item => `<article class="explore-card"><div><strong>${escapeHtml(item.name)}</strong><small class="localized-name" data-localize-name="${escapeHtml(item.name)}"></small></div><p>${escapeHtml(item.detail)}</p><small>${escapeHtml(tr('transitAnchor'))}: <span data-stop-id="${escapeHtml(item.stop.id)}" data-localize-name="${escapeHtml(item.stop.name)}">${escapeHtml(item.stop.name)}</span></small><a class="explore-source" href="${escapeHtml(item.source)}" target="_blank" rel="noreferrer">${escapeHtml(tr('destinationSource'))} ↗</a><button type="button" data-explore-stop="${escapeHtml(item.stop.id)}">${escapeHtml(tr('planHere'))} ↗</button></article>`).join('');
  localizeStopNodes(exploreCards);
  exploreCards.querySelectorAll('[data-explore-stop]').forEach(button => button.addEventListener('click', () => {
    const stop = state.data.stopsById[button.dataset.exploreStop];
    if (!stop) return;
    state.selectedTo = stop;
    toInput.value = stop.name;
    showSelectedLocalization(toInput, stop.name);
    toInput.closest('.place-field').classList.add('selected');
    if (state.selectedFrom) document.querySelector('#journey-form').requestSubmit();
    else showMessage(tr('chooseOrigin'));
  }));
}

document.querySelectorAll('[data-explore]').forEach(button => button.addEventListener('click', () => renderExplore(button.dataset.explore)));

function attachAutocomplete(input, box, key) {
  input.addEventListener('input', () => {
    state[key] = null;
    showSelectedLocalization(input, null);
    state.journey = null;
    stopPlayback();
    results.classList.add('hidden');
    input.closest('.place-field').classList.remove('selected');
    if (!state.data || input.value.trim().length < 2) { box.classList.remove('open'); return; }
    const matches = matchingStops(input.value).slice(0, 7);
    box.innerHTML = matches.map((stop, index) => `<button class="suggestion" type="button" data-index="${index}"><span class="suggestion-names"><strong>${escapeHtml(stop.name)}</strong><small class="localized-name" data-stop-id="${escapeHtml(stop.id)}" data-localize-name="${escapeHtml(stop.name)}"></small></span><small>${escapeHtml(serviceName({ system: stop.system }))}</small></button>`).join('') || `<div class="suggestion">${escapeHtml(tr('noSuggestions'))}</div>`;
    localizeStopNodes(box);
    box.classList.add('open');
    box.querySelectorAll('[data-index]').forEach(button => button.addEventListener('click', () => {
      const stop = matches[Number(button.dataset.index)];
      state[key] = stop;
      input.value = stop.name;
      showSelectedLocalization(input, stop.name);
      input.closest('.place-field').classList.add('selected');
      box.classList.remove('open');
    }));
  });
  document.addEventListener('click', event => { if (!box.contains(event.target) && event.target !== input) box.classList.remove('open'); });
}

function matchingStops(value) {
  const query = value.trim().toLowerCase();
  const aliases = regionalStopAliases[state.lang] || {};
  const direct = state.data.stops.filter(stop => stop.name.toLowerCase().includes(query) || localizedNameCache.get(`${state.lang}:${stop.name}`)?.toLowerCase().includes(query) || (aliases[stop.id] || []).some(alias => alias.toLowerCase().includes(query)));
  let matches = direct;
  if (!matches.length) {
    const words = query.split(/[^a-z0-9]+/).filter(word => word.length > 2);
    matches = state.data.stops.map(stop => {
      const name = stop.name.toLowerCase();
      const score = words.reduce((total, word) => total + (name.includes(word) ? (word === 'airport' ? 3 : 1) : 0), 0);
      return { stop, score };
    }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.stop.name.localeCompare(b.stop.name)).map(item => item.stop);
  }
  const collapsed = collapsePlatformSuggestions(matches);
  const rank = stop => {
    const name = stop.name.toLowerCase();
    if (name === query) return 0;
    if (name.startsWith(query)) return 1;
    if (name.split(/[^a-z0-9]+/).some(word => word.startsWith(query))) return 2;
    return 3;
  };
  collapsed.sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length || a.name.localeCompare(b.name));
  const systems = [...new Set(collapsed.map(stop => stop.system))];
  const firstForEachSystem = systems.map(system => collapsed.find(stop => stop.system === system));
  const preferredIds = new Set(firstForEachSystem.map(stop => stop.id));
  return [...firstForEachSystem, ...collapsed.filter(stop => !preferredIds.has(stop.id))];
}

function collapsePlatformSuggestions(stops) {
  const unique = new Map();
  for (const stop of stops) {
    const stationId = stop.parent || stop.id;
    const key = `${stop.system}|${stop.name.toLowerCase()}|${stationId}`;
    const current = unique.get(key);
    if (!current || (current.parent && !stop.parent)) unique.set(key, stop);
  }
  return [...unique.values()];
}

attachAutocomplete(fromInput, document.querySelector('#from-options'), 'selectedFrom');
attachAutocomplete(toInput, document.querySelector('#to-options'), 'selectedTo');

document.querySelector('#swap-button').addEventListener('click', () => {
  const from = state.selectedFrom; state.selectedFrom = state.selectedTo; state.selectedTo = from;
  const text = fromInput.value; fromInput.value = toInput.value; toInput.value = text;
  showSelectedLocalization(fromInput, state.selectedFrom?.name);
  showSelectedLocalization(toInput, state.selectedTo?.name);
});

document.querySelectorAll('[data-destination]').forEach(button => button.addEventListener('click', () => {
  toInput.value = button.dataset.destination; state.selectedTo = null; toInput.dispatchEvent(new Event('input'));
}));

document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
  const mode = button.dataset.mode;
  if (state.selectedModes.has(mode) && state.selectedModes.size === 1) return;
  if (state.selectedModes.has(mode)) state.selectedModes.delete(mode); else state.selectedModes.add(mode);
  button.setAttribute('aria-pressed', String(state.selectedModes.has(mode)));
  if (state.journey) {
    state.journey.options = attachSchedules(findRoutes(state.journey.from.id, state.journey.to.id), state.journey.travel);
    if (state.journey.options.length) renderRoutes(); else renderFilteredEmpty();
  }
}));

document.querySelector('#language-select').addEventListener('change', event => {
  stopPlayback();
  state.lang = event.currentTarget.value;
  try { window.localStorage?.setItem('wayfinder-language', state.lang); } catch { /* Keep the session language even if persistence is blocked. */ }
  applyLanguage();
  refreshVoiceStatus();
  showSelectedLocalization(fromInput, state.selectedFrom?.name);
  showSelectedLocalization(toInput, state.selectedTo?.name);
  renderExplore();
  if (state.journey) renderRoutes();
});

function showSelectedLocalization(input, name) {
  const target = input.closest('.place-field').querySelector('.place-localized');
  target.textContent = '';
  target.removeAttribute('data-localize-name');
  if (name && state.lang !== 'en') {
    const selected = input.id === 'from-stop' ? state.selectedFrom : state.selectedTo;
    if (selected?.id) target.dataset.stopId = selected.id;
    target.dataset.localizeName = name;
    localizeStopNodes(target);
  } else target.removeAttribute('data-stop-id');
}

async function localizeStopNodes(root) {
  if (!root) return;
  localizationJobs.get(root)?.controller.abort();
  if (state.lang === 'en') {
    for (const node of root.querySelectorAll('[data-localize-name]')) node.textContent = '';
    return;
  }
  const language = state.lang;
  const job = { controller: new AbortController() };
  localizationJobs.set(root, job);
  const nodes = [...root.querySelectorAll('[data-localize-name]')];
  if (root.matches?.('[data-localize-name]')) nodes.push(root);
  const missing = new Set();
  for (const node of nodes) {
    const name = node.dataset.localizeName;
    const alias = regionalStopAliases[language]?.[node.dataset.stopId]?.[0];
    const cached = localizedNameCache.get(`${language}:${name}`);
    if (alias) node.textContent = alias;
    else if (cached) node.textContent = cached;
    else missing.add(name);
  }
  if (!missing.size) return;
  try {
    // Wait briefly for typing to settle; only the latest suggestions need network transliteration.
    await new Promise(resolve => setTimeout(resolve, 160));
    if (job.controller.signal.aborted || localizationJobs.get(root) !== job) return;
    const pending = [...missing];
    while (pending.length) {
      const batch = pending.splice(0, 60);
      const response = await fetch('/api/transliterate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names: batch, language }), signal: job.controller.signal });
      if (!response.ok || job.controller.signal.aborted || localizationJobs.get(root) !== job) return;
      const data = await response.json();
      for (const [name, phonetic] of Object.entries(data.names || {})) {
        if (phonetic) localizedNameCache.set(`${language}:${name}`, phonetic);
      }
    }
    if (language !== state.lang || job.controller.signal.aborted || localizationJobs.get(root) !== job) return;
    for (const node of nodes) {
      if (node.isConnected) node.textContent = localizedNameCache.get(`${language}:${node.dataset.localizeName}`) || '';
    }
  } catch { /* Keep the original dataset spelling visible if transliteration is offline or superseded. */ }
}

function tr(key, values = {}) {
  let value = uiText[state.lang]?.[key] ?? uiText.en[key] ?? key;
  if (typeof value !== 'string') return value;
  for (const [name, replacement] of Object.entries(values)) value = value.replaceAll(`{${name}}`, String(replacement));
  return value;
}

function refreshVoiceStatus() {
  const output = document.querySelector('#voice-status');
  if (!output) return;
  const voices = 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
  const hasDeviceVoice = voices.some(voice => voice.lang.toLowerCase().startsWith(languageCodes[state.lang]));
  output.textContent = hasDeviceVoice ? tr('voiceDevice') : hostedSpeechConfigured ? tr('voiceHosted') : tr('voiceMissing');
}

async function loadVoiceStatus() {
  try {
    const response = await fetch('/api/status');
    if (response.ok) hostedSpeechConfigured = Boolean((await response.json()).voice);
  } catch { hostedSpeechConfigured = false; }
  refreshVoiceStatus();
  if ('speechSynthesis' in window) window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoiceStatus);
}

function applyLanguage() {
  document.documentElement.lang = languageTags[state.lang] || 'en-IN';
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = tr(node.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node => { node.placeholder = tr(node.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria]').forEach(node => { node.setAttribute('aria-label', tr(node.dataset.i18nAria)); });
  if (state.data) state.data.metroHourlyHint = metroHourlyHint(state.data.tables.metro_ridership_hourly || []);
  const status = document.querySelector('#data-status');
  if (state.data) status.textContent = tr('dataReady');
}

applyLanguage();
loadVoiceStatus();

document.querySelector('#journey-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!state.data) return;
  const from = state.selectedFrom;
  const to = state.selectedTo;
  if (!from || !to) {
    showMessage(tr('chooseStop'));
    if (!from) { fromInput.dispatchEvent(new Event('input')); fromInput.focus(); }
    if (!to) toInput.dispatchEvent(new Event('input'));
    return;
  }
  if (from.id === to.id) return showMessage(tr('differentStops'));
  state.selectedFrom = from; state.selectedTo = to;
  const travel = { date: departureDateInput.value, time: departureTimeInput.value };
  const options = attachSchedules(findRoutes(from.id, to.id), travel);
  if (!options.length) return renderNoRoute(from, to);
  state.journey = { from, to, options, travel };
  renderRoutes();
});

function findRoutes(fromId, toId) {
  const fromIds = state.data.stopIdsByStationId?.get(state.data.stopsById[fromId]?.parent || fromId) || [fromId];
  const toIds = state.data.stopIdsByStationId?.get(state.data.stopsById[toId]?.parent || toId) || [toId];
  const all = findRoutesExact(fromIds, toIds);
  const station = id => state.data.stopsById[id]?.parent || id;
  const signature = option => option.legs.map(leg => `${leg.route.id}:${station(leg.sequence[0].id)}:${station(leg.sequence.at(-1).id)}`).join('|');
  const unique = [...new Map(all.map(option => [signature(option), option])).values()]
    .filter(option => option.legs.every(leg => state.selectedModes.has(routeMode(leg.route))));
  unique.sort((a, b) => (a.legs.length - 1) * 4 + a.legs.reduce((n, leg) => n + leg.sequence.length, 0) - ((b.legs.length - 1) * 4 + b.legs.reduce((n, leg) => n + leg.sequence.length, 0)) || a.legs[0].route.short.localeCompare(b.legs[0].route.short));
  return unique.slice(0, 3);
}

function routeMode(route) {
  const system = String(route.system || '').toLowerCase();
  if (system.includes('bus') || route.type === '3') return 'bus';
  if (system.includes('metro')) return 'metro';
  if (system.includes('rail') || system.includes('train') || route.type === '2') return 'train';
  return 'bus';
}

function buildServiceDates(calendars, exceptions) {
  const output = new Map();
  const exceptionsByService = new Map();
  for (const row of exceptions) {
    if (!exceptionsByService.has(row.service_id)) exceptionsByService.set(row.service_id, []);
    exceptionsByService.get(row.service_id).push(row);
  }
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (const calendar of calendars) {
    const active = new Set();
    if (calendar.start_date && calendar.end_date) {
      const start = calendar.start_date, end = calendar.end_date;
      const date = new Date(Date.UTC(Number(start.slice(0, 4)), Number(start.slice(4, 6)) - 1, Number(start.slice(6))));
      while (true) {
        const key = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}`;
        if (key > end) break;
        if (key >= start && calendar[days[date.getUTCDay()]] === '1') active.add(key);
        date.setUTCDate(date.getUTCDate() + 1);
      }
    }
    output.set(calendar.service_id, active);
  }
  for (const [serviceId, rows] of exceptionsByService) {
    if (!output.has(serviceId)) output.set(serviceId, new Set());
    const active = output.get(serviceId);
    for (const row of rows) {
      if (row.exception_type === '1') active.add(row.date);
      else if (row.exception_type === '2') active.delete(row.date);
    }
  }
  return output;
}

function servicesShareDate(firstId, secondId) {
  if (!firstId || !secondId) return false;
  const cache = state.data.serviceOverlapCache;
  const key = [firstId, secondId].sort().join('|');
  if (cache.has(key)) return cache.get(key);
  const first = state.data.serviceDatesById.get(firstId) || new Set();
  const second = state.data.serviceDatesById.get(secondId) || new Set();
  const [smaller, larger] = first.size <= second.size ? [first, second] : [second, first];
  let shared = false;
  for (const date of smaller) if (larger.has(date)) { shared = true; break; }
  cache.set(key, shared);
  return shared;
}

function timeSeconds(value) {
  const match = String(value || '').match(/^(\d+):(\d{2}):(\d{2})$/);
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
}

function attachSchedules(options, travel) {
  if (!travel?.date || !travel?.time) return options.map(option => ({ ...option, schedule: null }));
  const key = travel.date.replaceAll('-', '');
  const requested = timeSeconds(`${travel.time}:00`) ?? 0;
  return options.map(option => ({ ...option, schedule: scheduledOption(option, key, requested) }))
    .sort((a, b) => Number(Boolean(b.schedule)) - Number(Boolean(a.schedule)));
}

function scheduledOption(option, dateKey, requested) {
  const activeOnDate = serviceId => state.data.serviceDatesById.get(serviceId)?.has(dateKey) || false;
  const first = option.legs[0];
  const second = option.legs[1];
  let best = null;
  for (const trip of first.pattern.trips) {
    if (!activeOnDate(trip.serviceId)) continue;
    const departure = timeSeconds(trip.times?.[first.startIndex]?.[1]);
    if (departure === null || departure < requested) continue;
    if (!second) {
      if (!best || departure < best.departure) best = { departure, transferWait: null };
      continue;
    }
    const arrival = timeSeconds(trip.times?.[first.endIndex]?.[0]);
    if (arrival === null) continue;
    let nextDeparture = Infinity;
    for (const transferTrip of second.pattern.trips) {
      if (!activeOnDate(transferTrip.serviceId)) continue;
      const transferDeparture = timeSeconds(transferTrip.times?.[second.startIndex]?.[1]);
      if (transferDeparture !== null && transferDeparture >= arrival + (option.transfer?.minimumSeconds || 300)) nextDeparture = Math.min(nextDeparture, transferDeparture);
    }
    if (!Number.isFinite(nextDeparture)) continue;
    if (!best || departure < best.departure) best = { departure, transferWait: Math.ceil((nextDeparture - arrival) / 60) };
  }
  return best;
}

function datasetTime(seconds) {
  if (seconds === null || seconds === undefined) return '';
  const hour = Math.floor(seconds / 3600);
  const minute = Math.floor((seconds % 3600) / 60);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function metroHourlyHint(rows) {
  const partialDates = new Set(rows.filter(row => row.is_partial === 'True').map(row => row.date));
  const complete = rows.filter(row => row.is_partial !== 'True' && row.date && !partialDates.has(row.date) && row.boardings !== undefined);
  const byPeriod = new Map([['7–9 AM', 0], ['4–6 PM', 0]]);
  const dates = new Set();
  for (const row of complete) {
    const hour = Number(row.hour), boardings = Number(row.boardings);
    if (!Number.isFinite(boardings)) continue;
    dates.add(row.date);
    if (hour === 7 || hour === 8) byPeriod.set('7–9 AM', byPeriod.get('7–9 AM') + boardings);
    if (hour === 16 || hour === 17) byPeriod.set('4–6 PM', byPeriod.get('4–6 PM') + boardings);
  }
  if (!dates.size) return '';
  const periods = [...byPeriod].sort((a, b) => b[1] - a[1]).filter(([, value]) => value > 0);
  const labels = periods.map(([label]) => label).join(' and ');
  return tr('historicalHourly', { days: dates.size, periods: uiText[state.lang].busyPeriods || labels });
}

function scheduledTransferWait(firstPattern, firstIndex, secondPattern, secondIndex, minimumSeconds) {
  let bestWait = Infinity;
  const departuresByService = new Map();
  for (const trip of secondPattern.trips) {
    const departure = timeSeconds(trip.times?.[secondIndex]?.[1]);
    if (departure === null) continue;
    if (!departuresByService.has(trip.serviceId)) departuresByService.set(trip.serviceId, []);
    departuresByService.get(trip.serviceId).push(departure);
  }
  for (const departures of departuresByService.values()) departures.sort((a, b) => a - b);
  for (const firstTrip of firstPattern.trips) {
    const arrival = timeSeconds(firstTrip.times?.[firstIndex]?.[0]);
    if (arrival === null) continue;
    for (const [serviceId, departures] of departuresByService) {
      if (!servicesShareDate(firstTrip.serviceId, serviceId)) continue;
      const threshold = arrival + minimumSeconds;
      let low = 0, high = departures.length;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (departures[middle] < threshold) low = middle + 1; else high = middle;
      }
      if (low < departures.length) bestWait = Math.min(bestWait, departures[low] - arrival);
    }
  }
  return Number.isFinite(bestWait) ? bestWait : null;
}

function findRoutesExact(fromIds, toIds) {
  const fromSet = new Set(Array.isArray(fromIds) ? fromIds : [fromIds]);
  const toSet = new Set(Array.isArray(toIds) ? toIds : [toIds]);
  const output = [];
  const patternsAtStop = new Map();
  for (const pattern of state.data.patterns) for (const stop of pattern.stops) {
    if (!patternsAtStop.has(stop.id)) patternsAtStop.set(stop.id, []);
    patternsAtStop.get(stop.id).push(pattern);
  }
  const walk = new Map();
  const addWalk = (a, b) => { if (!walk.has(a)) walk.set(a, new Set()); walk.get(a).add(b); };
  for (const row of state.data.tables?.pathways || []) {
    if (!row.from_stop_id || !row.to_stop_id) continue;
    addWalk(row.from_stop_id, row.to_stop_id);
    if (row.is_bidirectional === '1') addWalk(row.to_stop_id, row.from_stop_id);
  }
  const explicit = new Map();
  for (const row of state.data.tables?.transfers || []) {
    if (row.transfer_type === '3' || !row.from_stop_id || !row.to_stop_id) continue;
    if (!explicit.has(row.from_stop_id)) explicit.set(row.from_stop_id, []);
    explicit.get(row.from_stop_id).push(row);
  }
  const walkCache = new Map();
  const walkableFrom = id => {
    if (walkCache.has(id)) return walkCache.get(id);
    const found = new Set([id]), queue = [id];
    while (queue.length) for (const next of walk.get(queue.shift()) || []) if (!found.has(next)) { found.add(next); queue.push(next); }
    walkCache.set(id, found); return found;
  };
  for (const pattern of state.data.patterns) {
    const start = pattern.stops.findIndex(item => fromSet.has(item.id));
    const end = pattern.stops.findIndex((item, index) => index > start && toSet.has(item.id));
    if (start < 0 || end < 0) continue;
    const route = state.data.routesById?.[pattern.routeId] || state.data.routes.find(item => item.id === pattern.routeId);
    if (!route) continue;
    output.push({ legs: [{ route, pattern, startIndex: start, endIndex: end, sequence: pattern.stops.slice(start, end + 1) }] });
  }
  // Search a second service from each reachable alighting stop. Walkway edges
  // connect platforms within a station; GTFS transfer rows connect stations.
  const firstPatterns = state.data.patterns.filter(p => p.stops.some(s => fromSet.has(s.id)));
  for (const first of firstPatterns) {
    const firstStart = first.stops.findIndex(s => fromSet.has(s.id));
    if (firstStart < 0) continue;
    const firstRoute = state.data.routesById[first.routeId];
    if (!firstRoute) continue;
    for (let alight = firstStart + 1; alight < first.stops.length; alight++) {
      const alightId = first.stops[alight].id;
      const transferRows = explicit.get(alightId) || [];
      const targets = new Set(walkableFrom(alightId));
      for (const row of transferRows) {
        if (row.from_route_id && row.from_route_id !== first.routeId) continue;
        targets.add(row.to_stop_id);
      }
      for (const boardId of targets) for (const second of patternsAtStop.get(boardId) || []) {
        const secondStart = second.stops.findIndex(s => s.id === boardId);
        const secondEnd = second.stops.findIndex((s, i) => i > secondStart && toSet.has(s.id));
        if (secondStart < 0 || secondEnd < 0 || second.routeId === first.routeId) continue;
        const matchingRows = transferRows.filter(row => row.to_stop_id === boardId && (!row.from_route_id || row.from_route_id === first.routeId) && (!row.to_route_id || row.to_route_id === second.routeId));
        const matching = matchingRows.length > 0;
        if (boardId !== alightId && !targets.has(boardId)) continue;
        if (boardId !== alightId && !walkableFrom(alightId).has(boardId) && !matching) continue;
        const secondRoute = state.data.routesById[second.routeId];
        if (!secondRoute) continue;
        const pathwaySeconds = (state.data.tables?.pathways || []).filter(row =>
          (row.from_stop_id === alightId && row.to_stop_id === boardId) ||
          (row.is_bidirectional === '1' && row.from_stop_id === boardId && row.to_stop_id === alightId)
        ).map(row => Number(row.traversal_time)).filter(Number.isFinite);
        const transferMinimum = Math.max(300, ...matchingRows.map(row => Number(row.min_transfer_time) || 0), ...pathwaySeconds);
        const transferWait = scheduledTransferWait(first, alight, second, secondStart, transferMinimum);
        if (transferWait === null) continue;
        output.push({ legs: [
          { route: firstRoute, pattern: first, startIndex: firstStart, endIndex: alight, sequence: first.stops.slice(firstStart, alight + 1) },
          { route: secondRoute, pattern: second, startIndex: secondStart, endIndex: secondEnd, sequence: second.stops.slice(secondStart, secondEnd + 1) },
        ], transfer: { fromId: alightId, toId: boardId, minimumSeconds: transferMinimum, waitSeconds: transferWait } });
      }
    }
  }
  const signature = option => option.legs.map(leg => `${leg.route.id}:${leg.sequence[0].id}:${leg.sequence.at(-1).id}`).join('|');
  const unique = [...new Map(output.map(option => [signature(option), option])).values()];
  unique.sort((a, b) => (a.legs.length - 1) * 4 + a.legs.reduce((n, leg) => n + leg.sequence.length, 0) - ((b.legs.length - 1) * 4 + b.legs.reduce((n, leg) => n + leg.sequence.length, 0)) || a.legs[0].route.short.localeCompare(b.legs[0].route.short));
  return unique;
}

function renderRoutes() {
  results.classList.remove('hidden');
  const { from, to, options } = state.journey;
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">${escapeHtml(tr('yourJourney'))}</span><h2>${escapeHtml(from.name)} <span style="color:var(--orange)">→</span> ${escapeHtml(to.name)}</h2></div><span class="result-meta">${options.length} ${escapeHtml(options.length === 1 ? tr('option') : tr('options'))}</span></div>` + options.map((option, index) => {
    const scheduleWait = option.schedule?.transferWait ? tr('scheduleWait', { minutes: option.schedule.transferWait }) : '';
    const scheduleText = option.schedule
      ? tr('scheduleFound', { date: state.journey.travel.date, time: state.journey.travel.time, departure: datasetTime(option.schedule.departure), wait: scheduleWait })
      : tr('scheduleMissing', { date: state.journey.travel.date, time: state.journey.travel.time });
    const legsHtml = option.legs.map((leg, legIndex) => {
      const names = leg.sequence.map(item => state.data.stopsById[item.id]?.name || item.id);
      const departureTimes = leg.pattern.trips.map(trip => trip.times[leg.startIndex]?.[1]).filter(Boolean).sort();
      const timeSpan = departureTimes.length ? tr('departures', { first: displayTime(departureTimes[0]), last: displayTime(departureTimes.at(-1)), count: departureTimes.length.toLocaleString() }) : tr('scheduledTrips', { count: leg.pattern.trips.length.toLocaleString() });
      const sourceAge = routeMode(leg.route) === 'bus' ? tr('busSourceAge') : routeMode(leg.route) === 'metro' ? tr('metroSourceAge') : '';
      const detail = [timeSpan, serviceCalendarInfo(leg.pattern), sourceAge, fareFor(leg.route.id, leg.sequence[0].id, leg.sequence.at(-1).id)].filter(Boolean).join(' · ');
      const agency = agencyFor(leg.route.agency);
      const ridership = leg.route.system.toLowerCase().includes('metro') ? stationRidershipCard([names[0], names.at(-1)]) : '';
      const transferMinutes = option.transfer ? Math.ceil(option.transfer.minimumSeconds / 60) : 0;
      const transferFrom = state.data.stopsById[option.transfer?.fromId]?.name || option.transfer?.fromId || '';
      const transferTo = state.data.stopsById[option.transfer?.toId]?.name || option.transfer?.toId || '';
      const transfer = legIndex ? `<div class="route-sub transfer-note">${escapeHtml(tr('transferAt', { from: transferFrom, to: transferTo !== transferFrom ? ` → ${transferTo}` : '' }))} · ${escapeHtml(tr('transferCompatible', { minutes: transferMinutes }))}${option.transfer.waitSeconds > option.transfer.minimumSeconds ? escapeHtml(tr('scheduledWait', { minutes: Math.ceil(option.transfer.waitSeconds / 60) })) : ''}</div>` : '';
      return `${transfer}<div class="route-title">${escapeHtml(serviceName(leg.route))} · ${escapeHtml(leg.route.short || leg.route.name)}</div><div class="route-sub">${escapeHtml(names[0])} → ${escapeHtml(names.at(-1))} · ${names.length - 1} ${escapeHtml(tr('stops'))}${detail ? ` · ${escapeHtml(detail)}` : ''}</div>${agency ? `<a class="agency-link" href="${escapeHtml(agency.agency_url)}" target="_blank" rel="noreferrer">${escapeHtml(tr('official', { name: agency.agency_name }))}</a>` : ''}${ridership}<div class="steps">${names.map((name, i) => `<div class="step"><strong>${escapeHtml(name)}</strong><small class="localized-name" data-stop-id="${escapeHtml(leg.sequence[i].id)}" data-localize-name="${escapeHtml(name)}"></small><small>${escapeHtml(i === 0 ? tr('board') : i === names.length - 1 ? tr('getOff') : tr('along'))}</small></div>`).join('')}</div>`;
    }).join('');
    return `<article class="journey-card" data-route-index="${index}"><div class="leg-list"><div class="route-summary"><span class="route-sub">${escapeHtml(option.legs.length === 1 ? tr('direct') : tr('oneTransfer'))} · ${escapeHtml(tr('stopsTotal', { count: option.legs.reduce((sum, leg) => sum + leg.sequence.length - 1, 0) }))}. ${escapeHtml(tr('timesNote'))}</span><span class="route-pill">${escapeHtml(option.legs.length === 1 ? tr('direct') : tr('oneTransfer'))}</span></div><div class="schedule-result${option.schedule ? '' : ' unavailable'}">${escapeHtml(scheduleText)}</div>${legsHtml}</div><div class="ai-actions"><button class="ai-button primary" data-action="explain">${escapeHtml(tr('aiGuide'))}</button><button class="ai-button" data-action="speak">${escapeHtml(tr('spoken'))}</button><button class="ai-button" data-action="toggle-playback" disabled aria-pressed="false">${escapeHtml(tr('pause'))}</button></div><div class="result-message"></div></article>`;
  }).join('');
  results.querySelectorAll('[data-action="explain"]').forEach(button => button.addEventListener('click', () => explainRoute(Number(button.closest('[data-route-index]').dataset.routeIndex), button)));
  results.querySelectorAll('[data-action="speak"]').forEach(button => button.addEventListener('click', () => speakRoute(Number(button.closest('[data-route-index]').dataset.routeIndex), button)));
  localizeStopNodes(results);
  results.querySelectorAll('[data-action="toggle-playback"]').forEach(button => button.addEventListener('click', () => togglePlayback(button)));
  results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function displayTime(value) { return String(value).replace(/:(\d\d):00$/, ':$1'); }

function serviceName(route) {
  const mode = routeMode(route);
  if (mode === 'bus') return `MTC ${tr('bus')}`;
  if (mode === 'metro') return `${tr('city')} ${tr('metro')}`;
  return `${tr('suburban')} ${tr('train')}`;
}

function serviceCalendarInfo(pattern) {
  const calendarRows = [...new Set(pattern.trips.map(trip => trip.serviceId))].map(id => state.data.calendarsById[id]).filter(Boolean);
  if (!calendarRows.length) return '';
  const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayNames = uiText[state.lang].dailyDays;
  const dayIndex = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
  const active = dayKeys.filter(day => calendarRows.some(row => row[day] === '1'));
  const label = active.length === 7 ? tr('daily') : active.map(day => dayNames[dayIndex[day]]).join(', ');
  const starts = calendarRows.map(row => row.start_date).filter(Boolean).sort();
  const ends = calendarRows.map(row => row.end_date).filter(Boolean).sort();
  const pretty = value => value && value.length === 8 ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6)}` : value;
  const range = starts.length && ends.length ? ` · ${pretty(starts[0])}–${pretty(ends.at(-1))}` : '';
  return tr('calendar', { days: label, range });
}

function fareFor(routeId, fromId, toId) {
  const rules = state.data.tables?.fare_rules || [], attributes = state.data.tables?.fare_attributes || [];
  const fromZone = state.data.stopsById[fromId]?.zone;
  const toZone = state.data.stopsById[toId]?.zone;
  const routeRules = rules.filter(row => row.route_id?.trim() === routeId);
  const zoneRules = fromZone && toZone ? rules.filter(row =>
    (row.origin_id === fromZone && row.destination_id === toZone) ||
    (row.origin_id === toZone && row.destination_id === fromZone)
  ) : [];
  const ids = new Set([...(routeRules.length ? routeRules : zoneRules)].map(row => row.fare_id));
  const fares = attributes.filter(row => ids.has(row.fare_id));
  const prices = [...new Set(fares.map(row => `${row.currency_type || ''} ${row.price}`.trim()))];
  return prices.length ? tr('fare', { price: prices.map(price => price.replace(/^INR\s*/, '₹')).join('/') }) : '';
}

function stationRidershipCard(name) {
  const summary = state.data.tables?.metro_ridership_station_summary || [];
  const norm = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = Array.isArray(name) ? name : [name];
  const records = names.map(input => {
    const query = norm(input);
    if (!query) return null;
    return summary.find(row => [row.cmrl_name, row.canonical_station_name].some(alias => norm(alias) === query || norm(alias).includes(query) || query.includes(norm(alias))));
  }).filter((row, index, rows) => row && rows.indexOf(row) === index).slice(0, 2);
  if (!records.length && !state.data.metroHourlyHint) return '';
  const stationHint = records.length ? tr('historicalStation', { days: records[0].days_observed, values: records.map(row => `${row.canonical_station_name}: ${Math.round(Number(row.boardings_weekday)).toLocaleString()} ${tr('weekday')} / ${Math.round(Number(row.boardings_weekend)).toLocaleString()} ${tr('weekend')}`).join('; ') }) : '';
  const dailyRows = state.data.tables?.metro_ridership_stationflow_daily || [];
  const firstStation = records[0]?.cmrl_name;
  const recent = firstStation ? dailyRows.filter(row => norm(row.cmrl_name) === norm(firstStation) && row.is_partial !== 'True' && row.date && Number.isFinite(Number(row.boardings))).sort((a, b) => a.date.localeCompare(b.date)).slice(-7) : [];
  const max = Math.max(1, ...recent.map(row => Number(row.boardings)));
  const chart = recent.length ? `<div class="ridership-chart" role="img" aria-label="${escapeHtml(recent.map(row => `${row.date}: ${Number(row.boardings).toLocaleString()} boardings`).join(', '))}">${recent.map(row => `<span title="${escapeHtml(`${row.date}: ${Number(row.boardings).toLocaleString()}`)}"><i style="height:${Math.max(5, Number(row.boardings) / max * 100)}%"></i></span>`).join('')}</div>` : '';
  return `<div class="ridership-note">${stationHint ? `<div>${escapeHtml(stationHint)}</div>` : ''}${chart}${state.data.metroHourlyHint ? `<small>${escapeHtml(state.data.metroHourlyHint)}</small>` : ''}</div>`;
}

function agencyFor(id) {
  if (!id) return null;
  const agency = (state.data.tables?.agency || []).find(row => row.agency_id === id);
  return agency?.agency_url ? agency : null;
}

function selectedOption(index) { return state.journey.options[index]; }
function routeFacts(option) {
  const legs = option.legs;
  const stops = [state.data.stopsById[legs[0].sequence[0].id]?.name || legs[0].sequence[0].id];
  if (option.transfer) {
    const a = state.data.stopsById[option.transfer.fromId]?.name || option.transfer.fromId;
    const b = state.data.stopsById[option.transfer.toId]?.name || option.transfer.toId;
    stops.push(a); if (b !== a) stops.push(b);
  }
  const last = legs.at(-1).sequence.at(-1).id;
  stops.push(state.data.stopsById[last]?.name || last);
  return {
    from: state.journey.from.name, to: state.journey.to.name,
    service: [...new Set(legs.map(leg => leg.route.system))].join(' and '),
    route: legs.map(leg => `${leg.route.short || leg.route.name} (${leg.route.system})`).join(' then '),
    stopCount: legs.reduce((sum, leg) => sum + leg.sequence.length - 1, 0), stops,
    transfer: option.transfer ? 'One transfer between the listed services.' : 'Direct route.',
    selectedDeparture: state.journey.travel ? { date: state.journey.travel.date, around: state.journey.travel.time, nextDatasetDeparture: option.schedule ? datasetTime(option.schedule.departure) : null, transferWaitMinutes: option.schedule?.transferWait ?? null } : null,
    note: 'GTFS route patterns and historical timetables; not live.'
  };
}
function routeText(index) {
  const option = selectedOption(index);
  if (option.legs.length === 1) {
    const leg = option.legs[0];
    return tr('directSpeech', { from: state.journey.from.name, service: serviceName(leg.route), route: leg.route.short || leg.route.name, count: leg.sequence.length - 1, to: state.journey.to.name });
  }
  const [first, second] = option.legs;
  const transferFrom = state.data.stopsById[option.transfer.fromId]?.name || option.transfer.fromId;
  return tr('transferSpeech', { from: state.journey.from.name, firstService: serviceName(first.route), firstRoute: first.route.short || first.route.name, firstCount: first.sequence.length - 1, transferFrom, secondService: serviceName(second.route), secondRoute: second.route.short || second.route.name, secondCount: second.sequence.length - 1, to: state.journey.to.name });
}

async function explainRoute(index, button) {
  const card = button.closest('.journey-card'); button.disabled = true; button.textContent = tr('preparing');
  const option = selectedOption(index);
  try {
      const response = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageNames[state.lang], journey: routeFacts(option) }) });
    const data = await response.json(); if (!response.ok) throw new Error(data.error);
    card.querySelector('.result-message').innerHTML = `<div class="message ai-response">${formatGuideText(data.text)}</div>`;
  } catch (error) {
    const fallback = routeText(index);
    card.querySelector('.result-message').innerHTML = `<div class="message"><strong>${escapeHtml(tr('quickSummary'))}</strong><br>${escapeHtml(fallback)}<br><small>${escapeHtml(tr('aiBusy'))}</small></div>`;
  }
  button.disabled = false; button.textContent = tr('aiGuide');
}

async function speakRoute(index, button) {
  const card = button.closest('.journey-card'); button.disabled = true; button.textContent = tr('makingAudio');
  stopPlayback();
  try {
    let spokenText = routeText(index);
    if (state.lang !== 'en') {
      try {
        const option = selectedOption(index);
        const translated = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: languageNames[state.lang], speech: true, journey: routeFacts(option) }) });
        const translatedData = await translated.json(); if (!translated.ok) throw new Error(translatedData.error);
        spokenText = cleanGuideText(translatedData.text);
      } catch { /* A localized built-in route template remains available without the AI provider. */ }
    }
    const response = await fetch('/api/speech', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: spokenText, language: languageCodes[state.lang] }) });
    if (!response.ok) {
      const data = await response.json();
      if (!await playDeviceVoice(spokenText, languageCodes[state.lang], card)) throw new Error(data.error || 'Voice generation failed.');
      card.querySelector('.result-message').innerHTML = `<div class="message">${escapeHtml(tr('deviceVoice'))}</div>`;
    } else {
      const audio = new Audio(URL.createObjectURL(await response.blob()));
      state.playback = { type: 'audio', audio, card, paused: false };
      audio.onended = () => { URL.revokeObjectURL(audio.src); finishPlayback(); };
      audio.onerror = finishPlayback;
      await audio.play(); updatePlaybackButton();
      card.querySelector('.result-message').innerHTML = `<div class="message">${escapeHtml(tr('playing'))}</div>`;
    }
  } catch (error) {
    const fallbackText = routeText(index);
    if (await playDeviceVoice(fallbackText, languageCodes[state.lang], card)) {
      card.querySelector('.result-message').innerHTML = `<div class="message">${escapeHtml(tr('deviceVoice'))}</div>`;
    } else {
      card.querySelector('.result-message').innerHTML = `<div class="message">${escapeHtml(tr('audioUnavailable'))}</div>`;
    }
  }
  button.disabled = false; button.textContent = tr('spoken');
}

async function playDeviceVoice(text, language, card) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false;
  const synthesis = window.speechSynthesis;
  synthesis.cancel();
  let voices = synthesis.getVoices();
  if (!voices.length) {
    await new Promise(resolve => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      if (synthesis.addEventListener) synthesis.addEventListener('voiceschanged', finish, { once: true });
      else synthesis.onvoiceschanged = finish;
      setTimeout(finish, 1200);
    });
    voices = synthesis.getVoices();
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = languageTags[language] || 'en-IN';
  utterance.rate = 0.92;
  const match = voices.find(voice => voice.lang.toLowerCase().startsWith(language));
  if (language !== 'en' && !match) return false;
  if (match) utterance.voice = match;
  state.playback = { type: 'browser', utterance, card, paused: false };
  utterance.onend = finishPlayback;
  utterance.onerror = finishPlayback;
  synthesis.speak(utterance);
  updatePlaybackButton();
  return true;
}

function updatePlaybackButton() {
  document.querySelectorAll('[data-action="toggle-playback"]').forEach(button => {
    const active = state.playback && state.playback.card === button.closest('.journey-card');
    button.disabled = !active;
    button.textContent = active && state.playback.paused ? tr('resume') : tr('pause');
    button.setAttribute('aria-pressed', String(Boolean(active && state.playback.paused)));
  });
}

function togglePlayback(button) {
  const playback = state.playback;
  if (!playback || playback.card !== button.closest('.journey-card')) return;
  if (playback.type === 'audio') {
    if (playback.paused) playback.audio.play().catch(finishPlayback);
    else playback.audio.pause();
  } else if (playback.paused) window.speechSynthesis.resume();
  else window.speechSynthesis.pause();
  playback.paused = !playback.paused;
  updatePlaybackButton();
}

function finishPlayback() { state.playback = null; updatePlaybackButton(); }

function stopPlayback() {
  if (!state.playback) return;
  if (state.playback.type === 'audio') { state.playback.audio.pause(); state.playback.audio.currentTime = 0; }
  else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  state.playback = null;
  updatePlaybackButton();
}

function cleanGuideText(value) {
  return String(value || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/^\s{0,3}#{1,6}\s*/gm, '').replace(/^\s*[-*]\s+/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}
function formatGuideText(value) { return escapeHtml(cleanGuideText(value)).replace(/\n/g, '<br>'); }

function renderNoRoute(from, to) {
  results.classList.remove('hidden');
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">${escapeHtml(tr('noRouteTitle'))}</span><h2>${escapeHtml(tr('noRouteTitle'))}</h2></div></div><div class="message">${escapeHtml(tr('noRoute', { from: from.name, to: to.name }))}</div>`;
}
function renderFilteredEmpty() {
  results.classList.remove('hidden');
  results.innerHTML = `<div class="result-head"><div><span class="section-kicker">${escapeHtml(tr('showModes'))}</span><h2>${escapeHtml(tr('filteredTitle'))}</h2></div></div><div class="message">${escapeHtml(tr('filtered'))}</div>`;
}
function showMessage(text) { results.classList.remove('hidden'); results.innerHTML = `<div class="message">${escapeHtml(text)}</div>`; }
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }

boot();
