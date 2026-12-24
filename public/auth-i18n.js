// All authentication and citizen dashboard interface strings. Locale changes are local only.
export const locales = ["en", "ur", "ur-Latn", "ps", "sd"];
export const rtlLocales = new Set(["ur", "ps", "sd"]);
const rows = `authorityPortal|GOVERNMENT PORTAL|\u062d\u06a9\u0648\u0645\u062a\u06cc \u067e\u0648\u0631\u0679\u0644|Hukoomati portal|\u062f \u062d\u06a9\u0648\u0645\u062a \u067e\u0648\u0631\u067c\u0644|\u0633\u0631\u06aa\u0627\u0631\u064a \u067e\u0648\u0631\u067d\u0644
skip|Skip to content|براہ راست مواد پر جائیں|Seedha content par jayein|منځپانګې ته لاړ شئ|مواد ڏانهن وڃو
brandSub|Citizen services • Karachi|شہری خدمات • کراچی|Shehri khidmaat • Karachi|ښاري خدمتونه • کراچۍ|شهري خدمتون • ڪراچي
language|Language|زبان|Zabaan|ژبه|ٻولي
browse|Browse public services|عوامی خدمات دیکھیں|Awami khidmaat dekhein|عامه خدمتونه وګورئ|عوامي خدمتون ڏسو
logout|Sign out|لاگ آؤٹ|Log out karein|له حسابه ووځئ|لاگ آئوٽ ڪريو
heroBadge|A smarter Karachi starts with you|بہتر کراچی کی شروعات آپ سے|Behtar Karachi ki shuruaat aap se|د ښې کراچۍ پیل له تاسو کېږي|بهتر ڪراچي جي شروعات توهان کان
heroTitle|Your city. Your voice.|آپ کا شہر، آپ کی آواز|Aap ka shehar, aap ki awaaz|ستاسو ښار، ستاسو غږ|توهان جو شهر، توهان جو آواز
heroBody|Report civic issues, follow their progress, and help build a cleaner, safer Karachi.|شہری مسائل کی شکایت کریں، پیش رفت دیکھیں اور صاف، محفوظ کراچی بنانے میں مدد کریں۔|Shehri maslay report karein, un ki progress dekhein aur saaf, mehfooz Karachi banane mein madad karein.|ښاري ستونزې ثبت کړئ، پرمختګ یې وڅارئ او د پاکې او خوندي کراچۍ په جوړولو کې مرسته وکړئ.|شهري مسئلن جي شڪايت ڪريو، اڳڀرائي ڏسو ۽ صاف، محفوظ ڪراچي ٺاهڻ ۾ مدد ڪريو.
heroFirst|Report with a photo|تصویر کے ساتھ شکایت|Photo ke saath shikayat|له انځور سره شکایت|تصوير سان شڪايت
heroFirstBody|Send local issues to the right team.|مقامی مسئلہ متعلقہ ٹیم تک پہنچائیں۔|Maqami masla mutaliqa team tak pohanchayein.|سیمه ییزه ستونزه اړوندې ډلې ته ورسوئ.|مقامي مسئلو لاڳاپيل ٽيم تائين پهچايو.
heroSecond|Track every step|ہر مرحلے کی پیش رفت دیکھیں|Har marhalay ki progress dekhein|هر پړاو وڅارئ|هر مرحلي جي اڳڀرائي ڏسو
heroSecondBody|See the progress of civic requests.|شہری درخواستوں کی پیش رفت دیکھیں۔|Shehri darkhwaston ki progress dekhein.|د ښاري غوښتنو پرمختګ وګورئ.|شهري درخواستن جي اڳڀرائي ڏسو.
heroThird|Verify the solution|حل کی تصدیق کریں|Hal ki tasdeeq karein|د حل تصدیق وکړئ|حل جي تصديق ڪريو
heroThirdBody|Check before and after evidence.|پہلے اور بعد کے ثبوت دیکھیں۔|Pehlay aur baad ke saboot dekhein.|له کار مخکې او وروسته شواهد وګورئ.|اڳ ۽ پوءِ جا ثبوت ڏسو.
heroFoot|Built for citizens. Designed for accountability.|شہریوں کے لیے، جوابدہی کے لیے۔|Shehriyon ke liye, jawabdehi ke liye.|د ښاریانو او حساب ورکونې لپاره.|شهرين ۽ جوابدهي لاءِ.
portal|CITIZEN PORTAL|شہری پورٹل|Shehri portal|ښاري پورټل|شهري پورٽل
loginTitle|Welcome back|خوش آمدید|Khush aamdeed|بیا ښه راغلاست|ٻيهر ڀليڪار
loginSubtitle|Sign in to your citizen account.|اپنے شہری اکاؤنٹ میں لاگ ان کریں۔|Apne shehri account mein login karein.|خپل ښاري حساب ته ننوځئ.|پنهنجي شهري اڪائونٽ ۾ لاگ ان ڪريو.
notConfigured|Account access is not configured on this server yet. Add a Supabase public auth key to enable sign-in.|اس سرور پر اکاؤنٹ کی سہولت ابھی ترتیب نہیں دی گئی۔ لاگ ان فعال کرنے کے لیے Supabase کی عوامی Auth key شامل کریں۔|Is server par account access abhi configure nahi. Login ke liye Supabase ki public auth key shamil karein.|په دې سرور کې د حساب لاسرسی لا نه دی تنظیم شوی. د ننوتلو لپاره د Supabase عامه Auth key ورزیاته کړئ.|هن سرور تي اڪائونٽ جي سهولت اڃا ترتيب ڏنل ناهي. لاگ ان لاءِ Supabase جي عوامي Auth key شامل ڪريو.
email|Email address|ای میل ایڈریس|Email address|برېښنالیک|اي ميل پتو
password|Password|پاس ورڈ|Password|پټ نوم|پاسورڊ
show|Show|دکھائیں|Dikhayein|ښکاره کړئ|ڏيکاريو
hide|Hide|چھپائیں|Chupayein|پټ کړئ|لڪايو
forgotLink|Forgot your password?|پاس ورڈ بھول گئے؟|Password bhool gaye?|پټ نوم مو هېر شوی؟|پاسورڊ وسري ويو؟
login|Sign in|لاگ ان کریں|Login karein|ننوځئ|لاگ ان ڪريو
noAccount|New here?|نئے صارف ہیں؟|Naye user hain?|نوی کارن یاست؟|نوان استعمال ڪندڙ آهيو؟
signupLink|Create an account|اکاؤنٹ بنائیں|Account banayein|حساب جوړ کړئ|اڪائونٽ ٺاهيو
name|Full name|پورا نام|Poora naam|بشپړ نوم|پورو نالو
passwordHint|At least 8 characters.|کم از کم 8 حروف۔|Kam az kam 8 characters.|لږ تر لږه ۸ توري.|گهٽ ۾ گهٽ 8 اکر.
confirmPassword|Confirm password|پاس ورڈ دوبارہ لکھیں|Password dobara likhein|پټ نوم بیا ولیکئ|پاسورڊ ٻيهر لکو
signup|Create account|اکاؤنٹ بنائیں|Account banayein|حساب جوړ کړئ|اڪائونٽ ٺاهيو
hasAccount|Already have an account?|پہلے سے اکاؤنٹ ہے؟|Pehlay se account hai?|له مخکې حساب لرئ؟|اڳ ۾ اڪائونٽ آهي؟
sendReset|Send reset link|ری سیٹ لنک بھیجیں|Reset link bhejein|د بیا تنظیم لینک واستوئ|ري سيٽ لنڪ موڪليو
backLogin|Back to sign in|لاگ ان پر واپس جائیں|Login par wapas jayein|ننوتلو ته بېرته لاړ شئ|لاگ ان ڏانهن واپس وڃو
newPassword|New password|نیا پاس ورڈ|Naya password|نوی پټ نوم|نئون پاسورڊ
updatePassword|Update password|پاس ورڈ تبدیل کریں|Password tabdeel karein|پټ نوم بدل کړئ|پاسورڊ بدلايو
or|or|یا|ya|یا|يا
guestNote|No account is needed to view the public complaint map.|عوامی شکایات کا نقشہ دیکھنے کے لیے اکاؤنٹ کی ضرورت نہیں۔|Awami shikayaat ka map dekhne ke liye account zaroori nahi.|د عامه شکایتونو نقشې لیدلو لپاره حساب ته اړتیا نشته.|عوامي شڪايتن جو نقشو ڏسڻ لاءِ اڪائونٽ جي ضرورت ناهي.
dashboard|Dashboard|ڈیش بورڈ|Dashboard|ډشبورډ|ڊيش بورڊ
welcome|Welcome back,|خوش آمدید،|Khush aamdeed,|ښه راغلاست،|ڀليڪار،
dashboardIntro|Choose a service to report a problem or keep track of what is happening in your city.|مسئلے کی شکایت یا اپنے شہر کی پیش رفت دیکھنے کے لیے خدمت منتخب کریں۔|Masla report karne ya apne shehar ki progress dekhne ke liye service chunein.|د ستونزې د ثبتولو یا د خپل ښار د حالاتو څارلو لپاره خدمت وټاکئ.|مسئلي جي شڪايت يا پنهنجي شهر جي اڳڀرائي ڏسڻ لاءِ خدمت چونڊيو.
signedIn|Signed in|لاگ ان ہو چکے ہیں|Login ho chuka hai|حساب ته ننوتلي یاست|لاگ ان ٿيل آهي
report|Report an issue|شکایت درج کریں|Shikayat darj karein|ستونزه ثبت کړئ|شڪايت داخل ڪريو
reportBody|Upload a photo and submit a new civic complaint.|تصویر لگائیں اور نئی شہری شکایت بھیجیں۔|Photo lagayein aur nayi shehri shikayat bhejein.|انځور پورته کړئ او نوی ښاري شکایت واستوئ.|تصوير اپلوڊ ڪريو ۽ نئين شهري شڪايت موڪليو.
open|Open service|خدمت کھولیں|Service kholein|خدمت پرانیزئ|خدمت کوليو
track|Track complaints|شکایت کی پیش رفت دیکھیں|Shikayat ki progress dekhein|شکایتونه وڅارئ|شڪايتن جي اڳڀرائي ڏسو
trackBody|Look up a complaint by its reference number.|حوالہ نمبر سے شکایت تلاش کریں۔|Reference number se shikayat talash karein.|شکایت د حوالې په شمېره ولټوئ.|حوالي نمبر سان شڪايت ڳوليو.
map|Public city map|شہر کا عوامی نقشہ|Shehar ka awami map|د ښار عامه نقشه|شهر جو عوامي نقشو
mapBody|See public reports and civic issue locations.|عوامی شکایات اور شہری مسائل کے مقامات دیکھیں۔|Awami shikayaat aur shehri maslon ki jaghein dekhein.|عامه راپورونه او د ښاري ستونزو ځایونه وګورئ.|عوامي رپورٽون ۽ شهري مسئلن جا هنڌ ڏسو.
account|YOUR ACCOUNT|آپ کا اکاؤنٹ|Aap ka account|ستاسو حساب|توهان جو اڪائونٽ
footer|Civic technology for the people of Karachi|کراچی کے شہریوں کے لیے شہری ٹیکنالوجی|Karachi ke shehriyon ke liye civic technology|د کراچۍ د خلکو لپاره ښاري ټکنالوژي|ڪراچي جي ماڻهن لاءِ شهري ٽيڪنالاجي
signupTitle|Create your account|اپنا اکاؤنٹ بنائیں|Apna account banayein|خپل حساب جوړ کړئ|پنهنجو اڪائونٽ ٺاهيو
signupSubtitle|Join the citizen portal for easier access to city services.|شہری خدمات تک آسان رسائی کے لیے پورٹل استعمال کریں۔|Shehri khidmaat tak asaan rasai ke liye portal join karein.|ښاري خدمتونو ته د اسانه لاسرسي لپاره پورټل کې ګډون وکړئ.|شهري خدمتن تائين آسان رسائي لاءِ پورٽل ۾ شامل ٿيو.
forgotTitle|Forgot your password?|پاس ورڈ بھول گئے؟|Password bhool gaye?|پټ نوم مو هېر شوی؟|پاسورڊ وسري ويو؟
forgotSubtitle|Enter your email address to request a password reset link.|پاس ورڈ ری سیٹ لنک کے لیے اپنا ای میل درج کریں۔|Password reset link ke liye apni email likhein.|د پټ نوم د بیا تنظیم لینک لپاره خپل برېښنالیک ولیکئ.|پاسورڊ ري سيٽ لنڪ لاءِ پنهنجي اي ميل لکو.
resetTitle|Set a new password|نیا پاس ورڈ مقرر کریں|Naya password set karein|نوی پټ نوم وټاکئ|نئون پاسورڊ مقرر ڪريو
resetSubtitle|Choose a strong new password for your account.|اپنے اکاؤنٹ کے لیے مضبوط نیا پاس ورڈ منتخب کریں۔|Apne account ke liye mazboot naya password chunein.|خپل حساب ته یو پیاوړی نوی پټ نوم وټاکئ.|پنهنجي اڪائونٽ لاءِ مضبوط نئون پاسورڊ چونڊيو.
callbackTitle|Confirming your link|آپ کے لنک کی تصدیق|Aap ke link ki tasdeeq|ستاسو لینک تاییدېږي|توهان جي لنڪ جي تصديق
callbackSubtitle|Please wait while we check your account link.|براہِ کرم لنک کی تصدیق ہونے تک انتظار کریں۔|Meherbani karke link ki tasdeeq hone tak intezar karein.|مهرباني وکړئ د حساب لینک د تایید تر وخته انتظار وکړئ.|مهرباني ڪري لنڪ جي تصديق ٿيڻ تائين انتظار ڪريو.
loading|Please wait…|براہِ کرم انتظار کریں…|Meherbani karke intezar karein…|مهرباني وکړئ انتظار وکړئ…|مهرباني ڪري انتظار ڪريو…
invalidForm|Please check the required fields and try again.|ضروری معلومات درست کریں اور دوبارہ کوشش کریں۔|Zaroori maloomat durust karein aur dobara koshish karein.|اړین معلومات وګورئ او بیا هڅه وکړئ.|ضروري معلومات درست ڪريو ۽ ٻيهر ڪوشش ڪريو.
invalidEmail|Enter a valid email address.|درست ای میل ایڈریس درج کریں۔|Durust email address likhein.|سم برېښنالیک ولیکئ.|صحيح اي ميل پتو لکو.
weakPassword|Choose a password with at least 8 characters that meets the password requirements.|کم از کم 8 حروف کا پاس ورڈ منتخب کریں جو تمام شرائط پوری کرے۔|Kam az kam 8 characters ka password chunein jo tamam zarooriyat poori kare.|لږ تر لږه د ۸ تورو داسې پټ نوم وټاکئ چې شرطونه پوره کړي.|گهٽ ۾ گهٽ 8 اکرن جو پاسورڊ چونڊيو جيڪو شرطون پوريون ڪري.
passwordMismatch|Passwords do not match.|دونوں پاس ورڈ ایک جیسے نہیں ہیں۔|Dono passwords aik jaise nahi hain.|پټ نومونه سره سمون نه لري.|ٻئي پاسورڊ هڪجهڙا ناهن.
invalidCredentials|Could not sign in. Check your email and password.|لاگ ان نہیں ہوا۔ اپنا ای میل اور پاس ورڈ چیک کریں۔|Login nahi hua. Email aur password check karein.|ننوتل ونه شول. خپل برېښنالیک او پټ نوم وګورئ.|لاگ ان نه ٿيو. پنهنجي اي ميل ۽ پاسورڊ چيڪ ڪريو.
emailUnconfirmed|Please confirm your email address before signing in.|لاگ ان سے پہلے اپنے ای میل کی تصدیق کریں۔|Login se pehlay apni email confirm karein.|له ننوتلو مخکې خپل برېښنالیک تایید کړئ.|لاگ ان کان اڳ پنهنجي اي ميل جي تصديق ڪريو.
rateLimit|Too many attempts. Please wait a few minutes and try again.|بہت زیادہ کوششیں ہوئیں۔ کچھ منٹ بعد دوبارہ کوشش کریں۔|Bohat zyada koshishein hui hain. Kuch minute baad dobara try karein.|ډېرې هڅې شوې. څو دقیقې وروسته بیا هڅه وکړئ.|گهڻيون ڪوششون ٿيون آهن. ڪجهه منٽن کان پوءِ ٻيهر ڪوشش ڪريو.
serviceUnavailable|Account service is temporarily unavailable. Please try again later.|اکاؤنٹ کی سہولت عارضی طور پر دستیاب نہیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔|Account service filhaal available nahi. Kuch dair baad dobara koshish karein.|د حساب خدمت لنډمهاله نشته. وروسته بیا هڅه وکړئ.|اڪائونٽ سروس عارضي طور موجود ناهي. ڪجهه دير کان پوءِ ٻيهر ڪوشش ڪريو.
signupCheckEmail|Check your email for the confirmation link. If you already have an account, sign in instead.|تصدیقی لنک کے لیے اپنا ای میل دیکھیں۔ اگر پہلے سے اکاؤنٹ ہے تو لاگ ان کریں۔|Confirmation link ke liye email check karein. Agar account pehlay se hai to login karein.|د تایید لینک لپاره خپل برېښنالیک وګورئ. که حساب لرئ، ننوځئ.|تصديقي لنڪ لاءِ پنهنجي اي ميل ڏسو. جيڪڏهن اڪائونٽ اڳ ۾ آهي ته لاگ ان ڪريو.
resetSent|If an account exists for this address, a password reset link will be sent. Check your inbox and spam folder.|اگر اس ای میل پر اکاؤنٹ ہے تو ری سیٹ لنک بھیجا جائے گا۔ ان باکس اور اسپیم فولڈر دیکھیں۔|Agar is email par account hai to reset link bheja jayega. Inbox aur spam folder check karein.|که په دې پته حساب وي، د بیا تنظیم لینک به واستول شي. خپل انباکس او سپام وګورئ.|جيڪڏهن هن اي ميل تي اڪائونٽ آهي ته ري سيٽ لنڪ موڪليو ويندو. انباڪس ۽ اسپام فولڊر ڏسو.
badLink|This link is invalid or expired. Request a new link.|یہ لنک غلط ہے یا اس کی مدت ختم ہو چکی ہے۔ نیا لنک حاصل کریں۔|Yeh link ghalat hai ya expire ho gaya. Naya link lein.|دا لینک ناسم دی یا وخت یې تېر شوی. نوی لینک وغواړئ.|هي لنڪ غلط آهي يا ان جو وقت ختم ٿي ويو آهي. نئون لنڪ گهرو.
notSignedIn|Sign in to continue.|جاری رکھنے کے لیے لاگ ان کریں۔|Jaari rakhne ke liye login karein.|د دوام لپاره ننوځئ.|جاري رکڻ لاءِ لاگ ان ڪريو.
invalidRequest|The request could not be accepted. Please retry from this page.|درخواست قبول نہیں ہوئی۔ اسی صفحے سے دوبارہ کوشش کریں۔|Request accept nahi hui. Isi page se dobara try karein.|غوښتنه ونه منل شوه. له همدې پاڼې بیا هڅه وکړئ.|درخواست قبول نه ٿي. هن صفحي تان ٻيهر ڪوشش ڪريو.
passwordUpdated|Your password has been updated. Sign in with the new password.|آپ کا پاس ورڈ تبدیل ہو گیا ہے۔ نئے پاس ورڈ سے لاگ ان کریں۔|Aap ka password tabdeel ho gaya. Naye password se login karein.|ستاسو پټ نوم بدل شو. په نوي پټ نوم ننوځئ.|توهان جو پاسورڊ بدلجي ويو آهي. نئين پاسورڊ سان لاگ ان ڪريو.
logoutFailed|Could not complete sign-out. Please try again.|لاگ آؤٹ مکمل نہیں ہوا۔ دوبارہ کوشش کریں۔|Log out mukammal nahi hua. Dobara koshish karein.|له حسابه وتل بشپړ نه شول. بیا هڅه وکړئ.|لاگ آئوٽ مڪمل نه ٿيو. ٻيهر ڪوشش ڪريو.
accountFallback|Citizen|شہری|Shehri|ښاري|شهري
rolePortal|SARKAR SUNO AI PORTAL|سرکار سنو اے آئی پورٹل|Sarkar Suno AI Portal|سرکار سنو اې آی پورټل|سرڪار سنو اي آءِ پورٽل
roleTitle|How would you like to continue?|آپ کس حیثیت سے جاری رکھنا چاہتے ہیں؟|Aap kis haisiyat se jaari rakhna chahte hain?|تاسو په کوم رول دوام کول غواړئ؟|توهان ڪهڙي حيثيت سان جاري رکڻ چاهيو ٿا؟
roleSubtitle|Select your role to access the right services.|متعلقہ خدمات تک رسائی کے لیے اپنا کردار منتخب کریں۔|Mutaliqa khidmaat ke liye apna role chunein.|اړوندو خدمتونو ته د لاسرسي لپاره خپل رول وټاکئ.|لاڳاپيل خدمتن تائين رسائي لاءِ پنهنجو ڪردار چونڊيو.
citizen|Citizen|شہری|Shehri|ښاري|شهري
citizenBody|Report local issues, track your complaints and view public civic services.|مقامی مسائل کی شکایت کریں، پیش رفت دیکھیں اور عوامی شہری خدمات استعمال کریں۔|Maqami maslay report karein, shikayaat ki progress dekhein aur awami khidmaat istemal karein.|سیمه ییزې ستونزې ثبت، شکایتونه وڅارئ او عامه ښاري خدمتونه وګورئ.|مقامي مسئلن جي شڪايت ڪريو، اڳڀرائي ڏسو ۽ عوامي شهري خدمتون استعمال ڪريو.
citizenContinue|Continue as Citizen →|بطور شہری جاری رکھیں ←|Shehri ke taur par jaari rakhein →|د ښاري په توګه دوام ورکړئ ←|شهري طور جاري رکو ←
authority|Authority|سرکاری افسر|Sarkari afsar|چارواکی|سرڪاري عملدار
authorityBody|For authorized government officers to review and manage civic complaints.|مجاز سرکاری افسران کے لیے شہری شکایات دیکھنے اور ان کا انتظام کرنے کی سہولت۔|Mujaz sarkari afsaraan ke liye shehri shikayaat dekhne aur manage karne ki sahulat.|صلاحیت لرونکو دولتي چارواکو ته د ښاري شکایتونو د کتنې او سمبالښت لپاره.|اختيار يافته سرڪاري عملدارن لاءِ شهري شڪايتون ڏسڻ ۽ سنڀالڻ جي سهولت.
authorityContinue|Continue as Authority →|بطور سرکاری افسر جاری رکھیں ←|Sarkari afsar ke taur par jaari rakhein →|د چارواکي په توګه دوام ورکړئ ←|سرڪاري عملدار طور جاري رکو ←
roleFoot|Authority access requires an approved officer account. Citizens can create their own account.|سرکاری رسائی کے لیے منظور شدہ افسر اکاؤنٹ ضروری ہے۔ شہری اپنا اکاؤنٹ خود بنا سکتے ہیں۔|Sarkari access ke liye approved officer account zaroori hai. Shehri apna account khud bana sakte hain.|د چارواکي لاسرسي لپاره تایید شوی حساب اړین دی. ښاریان خپل حساب جوړولای شي.|سرڪاري رسائي لاءِ منظور ٿيل عملدار اڪائونٽ ضروري آهي. شهري پنهنجو اڪائونٽ ٺاهي سگهن ٿا.
authorityNote|Only approved authority accounts can sign in here. Contact your administrator for access.|صرف منظور شدہ سرکاری اکاؤنٹس یہاں لاگ ان کر سکتے ہیں۔ رسائی کے لیے منتظم سے رابطہ کریں۔|Sirf approved sarkari accounts yahan login kar sakte hain. Access ke liye administrator se rabta karein.|یوازې تایید شوي چارواکي دلته ننوتلای شي. د لاسرسي لپاره له مدیر سره اړیکه ونیسئ.|صرف منظور ٿيل سرڪاري اڪائونٽ هتي لاگ ان ڪري سگهن ٿا. رسائي لاءِ منتظم سان رابطو ڪريو.
citizenLoginTitle|Citizen login|شہری لاگ ان|Shehri login|د ښاري ننوتل|شهري لاگ ان
citizenLoginSubtitle|Sign in to report and track civic issues.|شہری مسائل کی شکایت اور پیش رفت کے لیے لاگ ان کریں۔|Shehri maslay report aur track karne ke liye login karein.|د ښاري ستونزو د ثبتولو او څارلو لپاره ننوځئ.|شهري مسئلن جي شڪايت ۽ اڳڀرائي لاءِ لاگ ان ڪريو.
authorityLoginTitle|Authority login|سرکاری افسر لاگ ان|Sarkari afsar login|د چارواکي ننوتل|سرڪاري عملدار لاگ ان
authorityLoginSubtitle|Sign in with your approved officer account.|اپنے منظور شدہ سرکاری اکاؤنٹ سے لاگ ان کریں۔|Apne approved officer account se login karein.|په خپل تایید شوي چارواکي حساب ننوځئ.|پنهنجي منظور ٿيل سرڪاري اڪائونٽ سان لاگ ان ڪريو.
roleMismatch|This account cannot sign in to the selected portal. Choose the correct role, or contact your administrator.|یہ اکاؤنٹ منتخب پورٹل میں لاگ ان نہیں کر سکتا۔ درست کردار منتخب کریں یا منتظم سے رابطہ کریں۔|Yeh account selected portal mein login nahi kar sakta. Durust role chunein ya administrator se rabta karein.|دا حساب ټاکل شوي پورټل ته نشي ننوتلای. سم رول وټاکئ یا له مدیر سره اړیکه ونیسئ.|هي اڪائونٽ چونڊيل پورٽل ۾ لاگ ان نٿو ڪري سگهي. صحيح ڪردار چونڊيو يا منتظم سان رابطو ڪريو.
authorityOnly|This service is restricted to approved authority accounts.|یہ سہولت صرف منظور شدہ سرکاری اکاؤنٹس کے لیے ہے۔|Yeh service sirf approved sarkari accounts ke liye hai.|دا خدمت یوازې تایید شویو چارواکو حسابونو ته ځانګړی دی.|هي خدمت صرف منظور ٿيل سرڪاري اڪائونٽن لاءِ آهي.`;
export const translations = Object.fromEntries(locales.map((locale) => [locale, {}]));
for (const line of rows.split("\n")) {
  const [key, ...values] = line.split("|");
  if (values.length !== locales.length) throw new Error(`Invalid translation row: ${key}`);
  locales.forEach((locale, index) => { translations[locale][key] = values[index]; });
}
