export const careBack = 'Back';
export const careLoading = 'Loading dosage';
export const careFailed = 'Something went wrong';
export const tryAgain = 'Try again';
export const everyoneLabel = 'Everyone';
export const addPerson = 'Add';
export const familyTitle = 'Family';
export const addMedicine = 'Add medicine';
export const fromPrescription = 'From a prescription';
export const todayWord = 'today';
export const thisWeek = 'This week';
export const allMedicines = 'All medicines';
export const refillLabel = 'Refill';
export const undoLabel = 'Undo';
export const skipLabel = 'Skip';
export const dueNow = 'Due now';
export const takeDose = 'Take';
export const markCompleteLabel = 'Done';
export const keepMedicineLabel = 'Keep taking';
export const completeCourseTitle = 'Mark this course complete?';
export const completeCourseConfirm = 'Mark complete';
export const dosageScreenTitle = 'Medicine dosage reminder';
export const dosageNote =
  'Tap the circle when you take a dose. When notifications are allowed, your phone alerts you at each set time even if MedMate is closed. Your schedule is saved to your account, so it is on every device you sign in on.';
export const dosageDisclaimer =
  'This schedule is a reminder you set yourself. Always follow your doctor’s or pharmacist’s instructions, and ask them before you change a dose.';
export const weekHint = 'Tap an earlier day to see it and mark doses you took.';
export const whatLead = 'What do you ';
export const whatAccent = 'take?';
export const setTheTimes =
  'Set the times. Your phone alerts you at those times when notifications are allowed, and we track how much is left.';
export const forWhom = 'For';
export const whoRequired = 'Choose who this medicine is for';
export const medicineNameLabel = 'Medicine name';
export const medicineNameRequired = 'Medicine name is required';
export const timeRequired = 'Add a time';
export const startRequired = 'Start date is required';
export const startInvalid = 'Start date is not valid';
export const endInvalid = 'End date is not valid';
export const stockInvalid = 'Stock cannot be negative';
export const foundInCatalogue = 'Found in the MedMate catalogue, so you can refill in one tap.';
export const howMuch = 'How much, and when';
export const doseLabel = 'Dose';
export const timesEachDay = 'Times each day';
export const withFood = 'With food';
export const daysLabel = 'Days';
export const everyDayHint = 'Every day. Tap days to pick only some.';
export const durationTitle = 'Duration and stock';
export const startsLabel = 'Starts';
export const endsLabel = 'Ends (optional)';
export const unitsInStock = 'Units in stock';
export const unitsHint = 'Tablets, capsules or ml you have now';
export const unitsPerDose = 'Units per dose';
export const unitsPerDoseHint = 'Set by the dose you pick';
export const remindersLabel = 'Dose reminders';
export const remindersHint = 'Phone alert at each dose time, even when MedMate is closed';
export const noteLabel = 'Note (optional)';
export const addToSchedule = 'Add to schedule';
export const saveMedicine = 'Save changes';
export const missedDose =
  'Missed a dose? Ask a pharmacist before taking a missed dose late, and never take two doses together to make up for it.';
export const familyScreenTitle = 'Family members';
export const familyLeadWords = 'Care for the whole ';
export const familyAccent = 'family';
export const familyLead =
  'Add parents, a spouse or children, then set up their medicine reminders in one place.';
export const scheduleLabel = 'Schedule';
export const youTag = 'You';
export const editMember = 'Edit';
export const addFamilyMember = 'Add family member';
export const familyPrivacy =
  'Family details are health information. They stay in your account and are shared with a pharmacy or doctor only for an order or consult you start.';
export const familyPermission =
  'Add an adult only with their permission. For children, you add them as their parent or guardian.';
export const newMemberTitle = 'New family member';
export const editMemberTitle = 'Family member';
export const whoAreYouAdding = 'Who are you adding?';
export const relationHint = 'Only two things are needed: the relation and a name.';
export const fullNameLabel = 'Full name';
export const fullNameHint = 'As written on their prescriptions';
export const nameRequired = 'Name is required';
export const howOld = 'How old are they?';
export const ageMode = 'Age';
export const birthdayMode = 'Birthday';
export const ageInYears = 'Age in years';
export const ageHint = 'Not sure of the birthday? An age is enough.';
export const ageOrBirthdayRequired = 'Age or birthday is required';
export const ageInvalid = 'Age must be between 0 and 120';
export const birthdayLabel = 'Birthday';
export const birthdayInvalid = 'Birthday is not valid';
export const consentRequired = 'Add this person only with their permission';
export const chooseDate = 'Choose a date';
export const previousMonth = 'Previous month';
export const nextMonth = 'Next month';
export const previousYear = 'Previous year';
export const nextYear = 'Next year';
export const chooseYear = 'Choose year';
export const showCalendar = 'Show calendar';
export const previousDecade = 'Previous decade';
export const nextDecade = 'Next decade';
export const closeBirthday = 'Close birthday';

export function yearChoiceLabel(year: number): string {
  return `Year ${year}`;
}
export const weekLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
export const endsBeforeStarts = 'Ends must be on or after Starts';
export const healthDetails = 'Health details';
export const optionalTag = 'Optional';
export const healthHint = 'Helps the pharmacist and doctor keep them safe. Tap what applies.';
export const conditionsLabel = 'Ongoing conditions';
export const allergiesLabel = 'Allergies to medicines';
export const mobileLabel = 'Their mobile number (optional)';
export const mobileHint = 'Useful if a pharmacist or doctor needs to reach them';
export const addToFamily = 'Add to family';
export const saveMember = 'Save';
export const savedNote =
  'Saved to your account only. Shared with a pharmacy or doctor only for an order or consult you start. They can ask you to remove it at any time.';
export const remindersBar = 'Reminders from prescription';
export const scheduleLead = 'Turn it into ';
export const scheduleAccent = 'a schedule';
export const checkEachLine = 'Check each line, then confirm.';
export const prescriptionEmpty = 'No prescription is waiting to be scheduled.';
export const whoseMedicines = 'Whose medicines are these?';
export const asWritten = 'As written on your e-prescription';
export const rxTag = 'Rx';
export const daysField = 'For how many days';
export const addTime = 'Add time';
export const removeTime = 'Remove time';
export const courseStock = 'Tablets or doses you have for this course';
export const nothingStarts =
  'Nothing starts until you tap Confirm. You can change or stop any reminder later in Medicine schedule.';
export const lookUp = 'Look up';
export const alreadyScheduled = 'Already scheduled';

export function takeLabel(name: string): string {
  return `${takeDose} ${name}`;
}

export function undoName(name: string): string {
  return `${undoLabel} ${name}`;
}

export function skipName(name: string): string {
  return `${skipLabel} ${name}`;
}

export function markCompleteName(name: string): string {
  return `${markCompleteLabel} ${name}`;
}

export function completeCourseMessage(name: string): string {
  return `${name} will leave your dosage list and its reminders will stop. You can add it again later if you need to.`;
}

export function editName(name: string): string {
  return `${editMember} ${name}`;
}

export function scheduleName(name: string): string {
  return `${scheduleLabel} ${name}`;
}

export function noteCount(note: string): string {
  return `${note.length}/120`;
}

export function timesCount(count: number): string {
  return `Times each day · ${count} of up to 6`;
}
