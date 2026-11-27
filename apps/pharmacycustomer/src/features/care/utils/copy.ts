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
export const dosageNote =
  'Tap the circle when you take a dose. Reminders show in the app at dose time.';
export const dosageDisclaimer = 'This schedule is a reminder you set yourself.';
export const whatDoYouTake = 'What do you take?';
export const setTheTimes = 'Set the times. Reminders show in the app.';
export const forWhom = 'For';
export const medicineNameLabel = 'Medicine name';
export const foundInCatalogue = 'Found in the MedMate catalogue, so you can refill it';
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
export const remindersHint = 'In the app at dose time, while MedMate is installed';
export const noteLabel = 'Note (optional)';
export const addToSchedule = 'Add to schedule';
export const saveMedicine = 'Save changes';
export const missedDose = 'Missed a dose? Ask a pharmacist before taking an extra one.';
export const familyHeading = 'Care for the whole family';
export const familyLead = 'Add parents, a spouse or children, then set their medicines.';
export const scheduleLabel = 'Schedule';
export const youTag = 'You';
export const editMember = 'Edit';
export const addFamilyMember = 'Add family member';
export const familyPrivacy = 'Family details are health information. They stay on your account.';
export const familyPermission = 'Add an adult only with their permission.';
export const newMemberTitle = 'New family member';
export const editMemberTitle = 'Family member';
export const whoAreYouAdding = 'Who are you adding?';
export const relationHint = 'Only two things are needed: the relation and a name.';
export const fullNameLabel = 'Full name';
export const fullNameHint = 'As written on their prescriptions';
export const howOld = 'How old are they?';
export const ageMode = 'Age';
export const birthdayMode = 'Birthday';
export const ageInYears = 'Age in years';
export const ageHint = 'Not sure of the birthday? An age is enough.';
export const birthdayLabel = 'Birthday';
export const healthDetails = 'Health details';
export const optionalTag = 'Optional';
export const healthHint = 'Helps the pharmacist and doctor keep your family safer.';
export const conditionsLabel = 'Ongoing conditions';
export const allergiesLabel = 'Allergies to medicines';
export const mobileLabel = 'Their mobile number (optional)';
export const mobileHint = 'Useful if a pharmacist or doctor needs to call them.';
export const addToFamily = 'Add to family';
export const saveMember = 'Save';
export const savedNote = 'Saved to your account only. Shared with a pharmacist when you order.';
export const prescriptionTitle = 'Turn it into a schedule';
export const prescriptionEmpty = 'No prescription is waiting to be scheduled.';
export const whoseMedicines = 'Whose medicines are these?';
export const asWritten = 'As written on your e-prescription';
export const rxTag = 'Rx';
export const daysField = 'For how many days';
export const addTime = 'Add time';
export const removeTime = 'Remove time';
export const courseStock = 'Tablets or doses you have for this course';
export const nothingStarts = 'Nothing starts until you tap Confirm.';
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
