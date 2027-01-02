import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';
import metadata from 'libphonenumber-js/metadata.min.json';

export function setupPhone(form: HTMLFormElement) {
  const input = form.querySelector<HTMLInputElement>('#phone')!;
  const selector = form.querySelector<HTMLSelectElement>('#phone-country')!;
  const display = form.querySelector<HTMLElement>('.dial-label')!;
  const regions = new Intl.DisplayNames(['en'], { type: 'region' });
  const name = (code: CountryCode) => regions.of(code) || code;
  const flag = (code: CountryCode) => String.fromCodePoint(...Array.from(code, letter => letter.charCodeAt(0) + 127397));
  const countries = getCountries().sort((a, b) => name(a).localeCompare(name(b), 'en'));
  for (const code of countries) {
    selector.add(new Option(name(code) + ' ' + flag(code) + ' +' + getCountryCallingCode(code), code, code === 'IN', code === 'IN'));
  }

  const selected = () => selector.value as CountryCode;
  const number = () => input.value.trim().replace(/^00/, '+');
  const parse = () => parsePhoneNumberFromString(number(), { defaultCountry: selected(), extract: false });
  const callingCodes: Record<string, string[]> = metadata.country_calling_codes;

  function refresh() {
    const text = number();
    const international = text.startsWith('+');
    if (international) {
      const digits = new AsYouType();
      digits.input(text);
      const prefix = digits.getCallingCode();
      // Shared codes such as +1 need more digits to identify the region.
      if (prefix && callingCodes[prefix]) {
        selector.value = digits.getCountry() ||
          (callingCodes[prefix].includes(selected()) ? selected() : callingCodes[prefix][0]);
      }
    }
    const code = selected();
    display.textContent = flag(code) + ' ' + (international ? code : '+' + getCountryCallingCode(code));
    selector.title = name(code) + ' (+' + getCountryCallingCode(code) + ')';
  }

  selector.addEventListener('change', () => {
    // Keep the subscriber number when overriding a typed international prefix.
    if (number().startsWith('+')) {
      const digits = new AsYouType();
      digits.input(number());
      input.value = digits.getChars().slice(1 + (digits.getCallingCode()?.length ?? 0));
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  input.addEventListener('input', refresh);
  form.addEventListener('reset', () => queueMicrotask(refresh));
  refresh();
  selector.parentElement!.hidden = false;
  input.placeholder = 'Phone number';

  return {
    valid() {
      if (!number()) return true;
      const phone = parse();
      return !!phone?.isPossible() && !phone.ext && !phone.isNonGeographic();
    },
    details() {
      refresh();
      const phone = parse();
      return phone ? { number: phone.number, country: name(phone.country ?? selected()) } : null;
    }
  };
}
