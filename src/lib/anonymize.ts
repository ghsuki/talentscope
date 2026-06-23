const NAME_LINE_PATTERN = /^[A-Z][a-z]+ ([A-Z][a-z]+ )?[A-Z][a-z]+$/m

const NAME_TOKENS = [
  'Priya', 'Vikram', 'Ananya', 'Rahul', 'Amit', 'Sneha',
  'Rohan', 'Pooja', 'Arjun', 'Divya', 'Kiran', 'Meera',
  'Raj', 'Ravi', 'Neha', 'Anil', 'Sunita', 'Suresh',
  'Karan', 'Nisha', 'Akshay', 'Deepika', 'Sanjay', 'Priyanka',
  'Nitin', 'Shreya', 'Abhishek', 'Anjali', 'Varun', 'Isha',
  'Aryan', 'Kirti', 'Harsh', 'Sonal', 'Ayush', 'Anu',
]

const PRONOUN_MAP: [RegExp, string][] = [
  [/\bshe\b/gi, 'they'],
  [/\bher\b/gi, 'their'],
  [/\bhers\b/gi, 'theirs'],
  [/\bhe\b/gi, 'they'],
  [/\bhim\b/gi, 'them'],
  [/\bhis\b/gi, 'their'],
]

const CONTACT_PATTERN =
  /[\w.+-]+@[\w-]+\.\w{2,}|linkedin\.com\/in\/[^\s]+|\b\d{10}\b|\+91[\s-]?\d{10}/gi

export function stripPII(text: string): string {
  let cleaned = text

  cleaned = cleaned.replace(CONTACT_PATTERN, '[REDACTED]')
  cleaned = cleaned.replace(NAME_LINE_PATTERN, '[CANDIDATE]')

  for (const name of NAME_TOKENS) {
    cleaned = cleaned.replace(new RegExp(`\\b${name}\\b`, 'gi'), '[NAME]')
  }

  for (const [pattern, replacement] of PRONOUN_MAP) {
    cleaned = cleaned.replace(pattern, replacement)
  }

  return cleaned
}
