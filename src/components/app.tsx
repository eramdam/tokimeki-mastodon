import type { SubmitEventHandler } from "react";
import { useEffect, useState } from "react";
import { mastodonHelpers } from "../helpers/mastodon";
import { storeActions, useStore } from "../store";
import { navigate } from "astro:transitions/client";

export function App() {
  const [instanceUrl, setInstanceUrl] = useState("");
  const store = useStore.getState();
  const onSubmit: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();

    try {
      const { clientId, clientSecret } =
        await mastodonHelpers.registerMastodonApplication(
          instanceUrl,
          window.location.origin,
        );
      console.log({ clientId, clientSecret });

      if (clientId && clientSecret) {
        const savedInstanceUrl = instanceUrl.replace(/\/$/, "");
        storeActions.saveFediCredentials({
          instanceUrl: savedInstanceUrl,
          clientId,
          clientSecret,
        });

        location.href = mastodonHelpers.getAuthURL({
          instanceUrl: savedInstanceUrl,
          clientId,
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const onMastodonCode = async (code: string) => {
    if (store.service === "fedi") {
      const { clientId, clientSecret, instanceUrl } = store.credentials;
      if (!clientId || !clientSecret || !instanceUrl) {
        return;
      }
      const { access_token } =
        (await mastodonHelpers.getAccessToken({
          clientId,
          clientSecret,
          instanceUrl,
          code,
        })) ?? {};
      if (!access_token) {
        return;
      }

      mastodonHelpers.initClient({ instanceUrl, accessToken: access_token });
      storeActions.saveFediAccessToken(access_token);
      navigate("/");
      console.log("navigated");
      console.log(await mastodonHelpers.verifyCredentials());
    }
  };

  useEffect(() => {
    const codeFromURL = new URLSearchParams(window.location.search).get("code");
    if (codeFromURL) {
      onMastodonCode(codeFromURL);
    }
  });

  return (
    <>
      <form onSubmit={onSubmit}>
        <label>
          Instance domain
          <input
            type="text"
            name="instanceUrl"
            required
            value={instanceUrl}
            onInput={(e) => {
              const val = e.currentTarget.value;
              setInstanceUrl(
                val.startsWith("https://") ? val : `https://${val}`,
              );
            }}
          />
        </label>
        <button type="submit">Login</button>
      </form>
    </>
  );
}
