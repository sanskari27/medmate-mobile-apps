export const accountTitle = 'My account';
export const editProfile = 'Edit';
export const editProfileTitle = 'Edit profile';
export const accountBack = 'Account';
export const verifiedLabel = 'verified';
export const completeProfile = 'Complete';
export const profileComplete = (percent: number) => `Profile ${percent}% complete`;
export const medmateMoney = 'MedMate Money';
export const useAtCheckout = 'Use at checkout';
export const ordersAndSavings = 'Orders and savings';
export const myOrders = 'My orders';
export const ordersStat = 'Orders';
export const deliveredStat = 'Delivered';
export const prescriptionsStat = 'Prescriptions';
export function myOrdersDetail(orderCount: number, inProgress: number): string {
  if (orderCount === 0) return 'No orders yet';
  const orders = orderCount === 1 ? '1 order' : `${orderCount} orders`;
  if (inProgress === 0) return orders;
  const progress = inProgress === 1 ? '1 in progress' : `${inProgress} in progress`;
  return `${orders} · ${progress}`;
}
export const offersAndCoupons = 'Offers and coupons';
export const offersDetail = 'Coupons you can use today';
export const referAndEarn = 'Refer and earn';
export const referDetail = 'You both get ₹100 off';
export const healthGroup = 'Health';
export const myPrescriptions = 'My prescriptions';
export const prescriptionsDetail = 'Prescriptions saved on your account';
export const myMedicineRequests = 'My medicine requests';
export const requestsDetail = 'Can’t find a medicine nearby? Ask us to get it';
export const dosageReminder = 'Medicine dosage reminder';
export const dosageDetail = 'Reminders and refills for the family';
export const familyMembers = 'Family members';
export const familyDetail = 'Add parents, spouse or children';
export const consultation = 'Need a consultation?';
export const consultationDetail = 'Talk to a registered doctor';
export const doctorCallQuestion = 'How does the doctor call work?';
export const addressesGroup = 'Addresses';
export const savedAddresses = 'Saved addresses';
export const settingsGroup = 'Settings';
export const appearanceRow = 'Appearance';
export const themeLabels = { system: 'System', light: 'Light', dark: 'Dark' } as const;
export const notificationsRow = 'Notifications';
export const privacyRow = 'Privacy and permissions';
export const privacyDetail = 'Permissions, consents, and deleting your data';
export const helpGroup = 'Help and legal';
export const helpRow = 'Help and support';
export const helpDetail = 'FAQs and order help';
export const privacyPolicy = 'Privacy Policy';
export const termsAndConditions = 'Terms and Conditions';
export const paymentsAndRefunds = 'Payments and Refunds';
export const partnerRow = 'Partner with us';
export const partnerDetail = 'List your pharmacy on MedMate';
export const accountGroup = 'Account';
export const logOut = 'Log out';
export const logOutDetail = 'On this device';
export const deleteAccount = 'Delete my account';
export const deleteDetail = 'Erase your account and personal data';
export const profileLoadFailed = 'Profile could not be loaded';
export const tryProfileAgain = 'Try again';
export const addressCount = (count: number, label: string | null) =>
  label === null ? `${count} saved` : `Delivering to ${label} · ${count} saved`;

export const aboutYou = 'About you';
export const fullName = 'Full name';
export const fullNameHint = 'As on your prescriptions, so the pharmacist can match them';
export const emailOptional = 'Email (optional)';
export const emailPlaceholder = 'name@example.com';
export const emailHint =
  'For invoices and receipts. We don’t send offers by email unless you turn offers on.';
export const dateOfBirth = 'Date of birth';
export const birthdayHint = 'Helps the pharmacist check doses that depend on age';
export const genderLabel = 'Gender';
export const mobileLocked = (phone: string) =>
  `Mobile number: ${phone}. This is how you sign in, so it can’t be changed here.`;
export const healthDetails = 'Health details';
export const healthHint =
  'Optional. Helps pharmacists and doctors keep you safe. Shared only for an order or consult you start.';
export const bloodGroupLabel = 'Blood group';
export const tapToClear = 'Tap again to clear';
export const allergiesLabel = 'Allergies to medicines';
export const allergyPlaceholder = 'Any other allergy, for example ibuprofen';
export const emergencyContact = 'Emergency contact';
export const emergencyHint = 'Optional. Someone close to you, kept with your health details.';
export const emergencyName = 'Name';
export const emergencyNamePlaceholder = 'For example Rahul (brother)';
export const emergencyMobile = 'Mobile number';
export const countryCode = '+91';
export const savedSync =
  'Saved to your account and synced to every device you sign in. See the Privacy Policy.';
export const noChangesYet = 'No changes yet';
export const saveProfile = 'Save';
export const privacyTitle = 'Privacy and permissions';
export const privacyHeadline = 'You are in control';
export const privacyIntro =
  'Tap any item to allow it or turn it off. Turning something off is as easy as turning it on.';
export const devicePermissions = 'Device permissions';
export const permissionNote =
  'Asked only when a feature needs it. You can also change these in your phone’s settings.';
export const yourConsents = 'Your consents';
export const consentNote =
  'Health information and usage data are part of the Terms you accepted. Offers are optional and off unless you turned them on.';
export const whatAccountHolds = 'What your account holds';
export const heldMobile = 'Mobile number';
export const heldProfile = 'Profile details';
export const heldAddresses = 'Addresses';
export const heldPrescription = 'Prescription';
export const heldFamily = 'Family members';
export const heldSchedule = 'Medicine schedule';
export const heldSaved = 'Saved to your account so it is on every device you sign in on.';
export const yourData = 'Your data';
export const correctDetails = 'Correct my details';
export const correctDetail = 'Edit your name, birthday and health details';
export const deleteAccountRow = 'Delete my account';
export const allowedLabel = 'Allowed';
export const askMeLabel = 'Ask me';
export const logOutTitle = 'Log out';
export const logOutMessage = 'This signs you out on this device.';
export const staySignedIn = 'Stay signed in';
export const deleteTitle = 'Delete my account';
export const deleteMessage =
  'This erases the profile saved on your account and signs you out. This cannot be undone.';
export const keepAccount = 'Keep my account';

export const referTitle = 'Refer and earn';
export const inviteFriends = 'Invite friends';
export const youBothGet = 'You both get ';
export const hundred = '₹100';
export const referLead =
  'They save on health products in their first order, you earn MedMate Money.';
export const yourCode = 'Your referral code';
export const copyCode = 'Copy';
export const friendSaves = 'Your friend saves on health products';
export const youGetMoney = 'You get in MedMate Money';
export const howItWorks = 'How it works';
export const shareCode = 'Share your code';
export const shareCodeDetail =
  'Send your invite to friends and family who have not ordered on MedMate before.';
export const theySave = 'They save ₹100';
export const theySaveDetail =
  'On health products in their first order above ₹199. Prescription medicines are never discounted.';
export const youGet = 'You get ₹100';
export const youGetDetail = 'Added to your MedMate Money once their first order is delivered.';
export const stepLabel = (step: number) => `STEP ${step}`;
export const inviteMessageTitle = 'Your invite message';
export const inviteMessage = (code: string) =>
  `MedMate delivers medicines from licensed pharmacies nearby. Use my code ${code} and save ₹100 on health products in your first order above ₹199.`;
export const copyMessage = 'Copy message';
export const moneyBalance = (amount: string) => `MedMate Money balance ${amount}`;
export const moneyBalanceDetail = 'Referral rewards are added here. Use them at checkout.';
export const invitesNote =
  'Friends who join with your code are not listed in the app yet. When a friend’s first order is delivered, our team adds your ₹100 to MedMate Money.';
export const referralTerms = 'Terms of the referral offer';
export const referralTermsBody =
  'The ₹100 is for health products in a first order above ₹199. Prescription medicines are never discounted. Your ₹100 is added to MedMate Money after that order is delivered.';
export const inviteAction = 'Invite friends';

export const helpTitle = 'Help and support';
export const helpHeadlineLead = 'How can we ';
export const helpHeadlineAccent = 'help you?';
export const helpSearch = 'Search, for example refund or prescription';
export const browseLead = 'Browse by ';
export const browseAccent = 'topic';
export const faqLead = 'Frequently ';
export const faqAccent = 'asked';
export const stillNeedHelp = 'Still need help?';
export const stillNeedHelpBody =
  'Our support line is being set up. Until it is live, the pharmacy’s number on your order page is the fastest way to reach someone about a delivery.';
export const emergencyNote =
  'In a medical emergency, call 112 or go to the nearest hospital. MedMate is not an emergency service.';
export const grievanceLead = 'Grievance ';
export const grievanceAccent = 'Officer';
export const grievanceBody =
  'If we have not solved a complaint, or it is about your personal data, you can write to our Grievance Officer. Complaints are acknowledged within 24 hours, and we aim to resolve them within 15 days.';
export const grievanceLater =
  'The Grievance Officer’s details will be published here and in the Privacy Policy before launch.';
export const termsShort = 'Terms';

export const legalUpdated = 'Last updated 1 October 2026 · 11 sections';
export const legalCompany = 'Medmate India Technology Private Limited';
export const legalDraft =
  'Draft for the demo build. Items in [brackets] are still to be filled and the text reviewed by a lawyer before the app goes to the stores.';
export const onThisPage = 'On this page';
export const policyQuestions = 'Questions about this policy?';
export const policyQuestionsDetail = 'See Help and support for the ways to reach us.';
export const otherPolicies = 'Other policies';
export const deleteYourAccount = 'Delete your account';

export const partnerTitle = 'Partner with us';
export const partnerEyebrow = 'MedMate for pharmacies';
export const partnerHeadlineLead = 'Bring your pharmacy ';
export const partnerHeadlineAccent = 'online.';
export const partnerLead =
  'For licensed neighbourhood pharmacies in Bengaluru. We bring nearby customers and arrange delivery. You keep doing what you do best.';
export const licensed = 'Licensed';
export const pharmaciesOnly = 'Pharmacies only';
export const bengaluru = 'Bengaluru';
export const nowOnboarding = 'Now onboarding';
export const fourSteps = '4 steps';
export const toGoLive = 'To go live';
export const whyLead = 'Why partner ';
export const whyAccent = 'with us';
export const howLead = 'How it ';
export const howAccent = 'works';
export const whatYouNeed = 'What you need';
export const partnerDisclaimer =
  'Prescription medicines are dispensed only by a registered pharmacist, against a valid prescription. Medicines the law bans from online sale are never listed.';
export const registerLead = 'Register your ';
export const registerAccent = 'interest';
export const pharmacyName = 'Pharmacy name';
export const pharmacyNamePlaceholder = 'As on your drug licence';
export const areaLabel = 'Area in Bengaluru';
export const areaPlaceholder = 'For example Jayanagar 4th Block';
export const ownerMobile = 'Owner’s or manager’s mobile number';
export const partnerPhoneHint =
  'We use this number only to call you about partnering with MedMate. See our Privacy Policy.';
export const registerInterest = 'Register your interest';
export const interestSaved = 'We have your details. Our team will call you.';
export const interestFailed = 'We could not save that. Try again.';
