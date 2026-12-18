import type { Gate } from '../session/room';
import type { Account } from './account';

const PUBLISH_MS = 20_000;

export type Visibility = 'private' | 'friends' | 'public';

/** Liga uma sala à conta de quem criou: divulga pra quem pode ver e confere quem entra. */
export function createGate(account: Account, visibility: Visibility): Gate {
  let timer: ReturnType<typeof setInterval> | undefined;
  let publish = () => {};
  return {
    membersOnly: visibility === 'friends',
    async verify(ticket) {
      if (!account.name) return null;
      return (await account.client()).redeemTicket(ticket).catch(() => null);
    },
    open(describe) {
      if (visibility === 'private') return;
      publish = () => {
        void account
          .client()
          .then((client) => client.publishRoom({ ...describe(), visibility }))
          .catch(() => undefined);
      };
      publish();
      timer = setInterval(publish, PUBLISH_MS);
    },
    changed: () => publish(),
    close() {
      if (!timer) return;
      clearInterval(timer);
      publish = () => {};
      void account
        .client()
        .then((client) => client.closeRoom())
        .catch(() => undefined);
    },
  };
}
