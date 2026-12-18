import { find } from './dom';

const NAME_RULE = /^[A-Za-z0-9_]{3,16}$/;
const MIN_PASSWORD = 8;
type Step = 'choose' | 'name' | 'password';

export interface SignInActions {
  signIn(name: string, password: string): Promise<void>;
  signUp(name: string, password: string): Promise<void>;
}

/** Entrar ou criar conta, uma pergunta por vez. */
export class SignIn {
  private readonly root = find<HTMLFormElement>('#sign-in');
  private readonly name = find<HTMLInputElement>('#account-name');
  private readonly password = find<HTMLInputElement>('#account-password');
  private readonly again = find<HTMLInputElement>('#account-again');
  private readonly next = find<HTMLButtonElement>('#sign-next');
  private readonly status = find<HTMLElement>('#sign-status');
  private readonly strength = find<HTMLElement>('#strength');
  private step: Step = 'choose';
  private creating = false;

  constructor(private readonly actions: SignInActions) {
    find('#choose-create').addEventListener('click', () => this.begin(true));
    find('#choose-enter').addEventListener('click', () => this.begin(false));
    find('#sign-back').addEventListener('click', () => this.go(this.step === 'password' ? 'name' : 'choose'));
    find<HTMLInputElement>('#show-password').addEventListener('change', (e) => {
      const type = (e.target as HTMLInputElement).checked ? 'text' : 'password';
      this.password.type = this.again.type = type;
    });
    this.name.addEventListener('input', () => this.say(''));
    this.password.addEventListener('input', () => this.measure());
    this.root.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.step === 'name') this.checkName();
      else if (this.step === 'password') void this.finish();
    });
    this.go('choose');
  }

  reset(): void {
    this.password.value = this.again.value = '';
    this.go('choose');
  }

  private begin(creating: boolean): void {
    this.creating = creating;
    this.go('name');
  }

  private go(step: Step): void {
    this.step = step;
    this.say('');
    this.root.dataset.step = step;
    for (const part of this.root.querySelectorAll<HTMLElement>('[data-step]')) part.hidden = part.dataset.step !== step;
    find<HTMLElement>('#sign-nav').hidden = step === 'choose';
    find<HTMLElement>('#again-field').hidden = this.strength.hidden = find<HTMLElement>('#sign-warning').hidden = !this.creating;
    find('#name-question').textContent = this.creating ? 'como vão te chamar?' : 'quem é você mesmo?';
    find('#password-question').textContent = this.creating ? `uma senha pra ${this.name.value}` : `e a senha, ${this.name.value}?`;
    this.password.autocomplete = this.creating ? 'new-password' : 'current-password';
    this.next.textContent = step === 'name' ? 'próximo' : this.creating ? 'criar minha conta' : 'entrar';
    const steps = ['choose', 'name', 'password'];
    find('#sign-dots').replaceChildren(...steps.map((_, i) => Object.assign(document.createElement('i'), { className: i <= steps.indexOf(step) ? 'on' : '' })));
    if (step === 'name') this.name.focus();
    if (step === 'password') this.password.focus();
    this.measure();
  }

  private checkName(): void {
    this.name.value = this.name.value.trim();
    if (NAME_RULE.test(this.name.value)) this.go('password');
    else this.say('de 3 a 16 letras, números ou _. sem espaço nem acento.');
  }

  private measure(): void {
    const { length } = this.password.value;
    this.strength.dataset.level = String(length < MIN_PASSWORD ? 0 : length < 11 ? 1 : length < 15 ? 2 : 3);
    const words = length === 0 ? `pelo menos ${MIN_PASSWORD} caracteres` : length < MIN_PASSWORD ? `faltam ${MIN_PASSWORD - length}` : length < 11 ? 'dá pro gasto' : length < 15 ? 'boa' : 'cofre de banco';
    find('#strength span').textContent = words;
  }

  private async finish(): Promise<void> {
    const name = this.name.value;
    const password = this.password.value;
    if (!password) return this.say('falta a senha.');
    if (this.creating && password.length < MIN_PASSWORD) return this.say(`a senha precisa de ${MIN_PASSWORD} caracteres ou mais.`);
    if (this.creating && password !== this.again.value) return this.say('as duas senhas não estão iguais.');
    this.next.disabled = true;
    this.say(this.creating ? 'criando a conta' : 'entrando');
    try {
      await (this.creating ? this.actions.signUp(name, password) : this.actions.signIn(name, password));
      this.reset();
    } catch (error) {
      this.say((error as Error).message);
    } finally {
      this.next.disabled = false;
    }
  }

  private say(message: string): void {
    this.status.textContent = message;
  }
}
