"use client";

import {
  useState,
  useEffect,
  useRef,
  useActionState,
  ChangeEvent,
} from "react";
import { updateProfile } from "@/app/actions/user/settings/updateProfile";
import { useFormStatus } from "react-dom";
import BannerPart from "./Banner";
import PfpPart from "./Pfp";

import {
  faQuoteLeft,
  faFont,
  faLocationDot,
  faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";
import StyledTextarea from "@/app/components/styledComponents/StyledTextarea";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import StyledReactAsyncSelect from "@/app/components/styledComponents/StyledReactAsyncSelect";
import { getAirportById, getAirports } from "@/app/actions/picture/getMetadata";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { pgUser } from "@/app/types/data/pgUser";
import { requestPresignedUrl } from "@/app/actions/user/requestPresignedUrl";
import resetFields from "@/lib/resetFields";
import { getUser } from "@/app/actions/user/getUser";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import handleSubmit from "@/lib/submitWrapper";

const initialState: {
  banner: string;
  pfp: string;
  quickBio: string;
  bio: string;
  homeAirport: string;
  result: string;
} = {
  banner: "",
  pfp: "",
  quickBio: "",
  bio: "",
  homeAirport: "",
  result: "",
};

function SubmitButton({ showSubmitButton }: { showSubmitButton: boolean }) {
  const { pending } = useFormStatus();
  const [visible, setVisible] = useState(false);
  const [isFixed, setIsFixed] = useState(true);

  // Update visibility when showSubmitButton changes
  useEffect(() => {
    setVisible(showSubmitButton);
  }, [showSubmitButton]);

  useEffect(() => {
    const checkSpaceFromBottom = () => {
      const bottomSpace =
        document.documentElement.scrollHeight -
        window.innerHeight -
        window.scrollY;
      setIsFixed(bottomSpace >= 55);
    };

    checkSpaceFromBottom();
    window.addEventListener("scroll", checkSpaceFromBottom);
    window.addEventListener("resize", checkSpaceFromBottom);

    return () => {
      window.removeEventListener("scroll", checkSpaceFromBottom);
      window.removeEventListener("resize", checkSpaceFromBottom);
    };
  }, []);

  return (
    <>
      <div className={visible && isFixed ? "mt-16" : ""}></div>
      <div
        className={`${
          isFixed ? "fixed" : "block"
        } bottom-6 left-[calc((80+30+6)px*4)] right-[calc((30)px*4)] z-10 transition-transform duration-500 ${
          visible ? "translate-y-0" : "translate-y-[400%] fixed"
        }`}
      >
        <StyledButton
          submit
          icon={faFloppyDisk}
          text={pending ? "Saving changes..." : "Save changes"}
          buttonClassName="btn-blue"
          className="inline-block text-white"
          disabled={pending}
        />
      </div>
    </>
  );
}

export default function GeneralFormPage({ userId }: { userId: number }) {
  const [userObject, setUserObject] = useState();

  useEffect(() => {
    const fetch = async () => {
      const res = await getUser(userId, "id");
      setUserObject(res && JSON.parse(res));
    };
    fetch();
  }, [userId]);

  if (userObject) return <GeneralForm user={JSON.stringify(userObject)} />;
  else
    return (
      <div className="my-32">
        <LoadingAnimationCircle />
      </div>
    );
}

function GeneralForm({ user }: { user: string }) {
  const userObject: pgUser = JSON.parse(user);

  const updateProfileHandler = async (
    prevState: {
      banner: string;
      pfp: string;
      quickBio: string;
      bio: string;
      homeAirport: string;
      result: string;
    },
    formData: FormData,
  ) => {
    const newState = resetFields(prevState);

    const bannerMode = formData.get("bannerMode");
    const bannerImage = formData.get("bannerImage");
    let bannerUuid: string | null = null;

    if (
      bannerImage &&
      bannerImage instanceof File &&
      bannerImage.size > 0 &&
      bannerMode === "image"
    ) {
      // if image is uploaded and banner mode is image
      const bannerMimeType = bannerImage.type; // change this
      const bannerPresignedUrl: {
        uuid: string | null;
        presignedUrl: string | null;
        fields: string | null;
      } = JSON.parse(await requestPresignedUrl("banner", bannerMimeType));

      if (
        !bannerPresignedUrl.uuid ||
        !bannerPresignedUrl.presignedUrl ||
        !bannerPresignedUrl.fields
      ) {
        newState.banner = "Error initializing picture upload.";
        return { ...newState };
      }

      const fields = JSON.parse(bannerPresignedUrl.fields) as Record<
        string,
        string
      >;
      const pfpUploadFormData = new FormData();
      for (const [key, value] of Object.entries(fields)) {
        pfpUploadFormData.append(key, value);
      }

      pfpUploadFormData.append("file", bannerImage); // Ensure 'file' matches the field name expected by S3

      const upload = await fetch(bannerPresignedUrl.presignedUrl, {
        method: "POST",
        body: pfpUploadFormData,
      });
      if (!upload.ok) {
        newState.banner = "Error uploading the picture.";
        return { ...newState };
      }
      bannerUuid = bannerPresignedUrl.uuid;
    }

    const pfp = formData.get("pfp");
    let pfpUuid: string | null = null;
    const removePfp = formData.get("removePfp");

    if (pfp && pfp instanceof File && pfp.size > 0 && removePfp !== "remove") {
      // if pfp is uploaded and pfp is not in delete mode
      const pfpMimeType = pfp.type; // change this
      const pfpPresignedUrl: {
        uuid: string | null;
        presignedUrl: string | null;
        fields: string | null;
      } = JSON.parse(await requestPresignedUrl("pfp", pfpMimeType));

      if (
        !pfpPresignedUrl.uuid ||
        !pfpPresignedUrl.presignedUrl ||
        !pfpPresignedUrl.fields
      ) {
        newState.pfp = "Error initializing picture upload.";
        return { ...newState };
      }

      const fields = JSON.parse(pfpPresignedUrl.fields) as Record<
        string,
        string
      >;
      const pfpUploadFormData = new FormData();
      for (const [key, value] of Object.entries(fields)) {
        pfpUploadFormData.append(key, value);
      }

      pfpUploadFormData.append("file", pfp); // Ensure 'file' matches the field name expected by S3

      const upload = await fetch(pfpPresignedUrl.presignedUrl, {
        method: "POST",
        body: pfpUploadFormData,
      });
      if (!upload.ok) {
        newState.pfp = "Error uploading the picture.";
        return { ...newState };
      }
      pfpUuid = pfpPresignedUrl.uuid;
    }

    formData.delete("pfp"); // remove images so that we don't get error 413
    formData.delete("bannerImage");

    return await updateProfile(prevState, formData, bannerUuid, pfpUuid);
  };

  const [state, formAction] = useActionState(
    updateProfileHandler,
    initialState,
  );

  // ref thingies for updating the actual state of banner and pfp

  const bannerPartRef = useRef<{ setActual: () => void } | null>(null);
  const pfpPartRef = useRef<{ setActual: () => void } | null>(null);

  const [isBannerDefault, setIsBannerDefault] = useState(true);

  const sendBannerState = (bannerState: boolean) => {
    setIsBannerDefault(bannerState);
  };

  const [isPfpDefault, setIsPfpDefault] = useState(true);

  const [defaultQuickBio, setDefaultQuickBio] = useState(userObject.quick_bio);
  const [quickBio, setQuickBio] = useState(userObject.quick_bio);

  const [defaultBio, setDefaultBio] = useState(userObject.bio);
  const [bio, setBio] = useState(userObject.bio);

  const [defaultHomeAirportId, setDefaultHomeAirportId] = useState(
    userObject.home_airport_id,
  );
  const [homeAirportId, setHomeAirportId] = useState(
    userObject.home_airport_id,
  );

  const [homeAirportInputValue, setHomeAirportInputValue] = useState(""); // needed for the input thing to display the full name of the airport

  const [showSubmitButton, setShowSubmitButton] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const res = homeAirportId
        ? JSON.parse(await getAirportById(homeAirportId))
        : null;
      setHomeAirportInputValue(res ? `${res.ident} - ${res.name}` : "");
    };
    fetch();
  }, [homeAirportId]);

  useEffect(() => {
    // when form state changes
    if (state.result === "success") {
      // and the value of the state.result is success
      bannerPartRef?.current?.setActual();
      pfpPartRef?.current?.setActual();
      setDefaultQuickBio(quickBio);
      setDefaultBio(bio);
      setDefaultHomeAirportId(homeAirportId);
      state.result = "";
    }
  }, [state, state.result, bio, homeAirportId, quickBio]); // both state and state.result are required

  useEffect(() => {
    const strictTrim = (str: string) => str.replace(/^\s+|\s+$/g, "");
    if (
      defaultQuickBio !== quickBio ||
      strictTrim(defaultBio) !== strictTrim(bio) ||
      defaultHomeAirportId !== homeAirportId ||
      !isBannerDefault ||
      !isPfpDefault
    ) {
      setShowSubmitButton(true);
    } else {
      setShowSubmitButton(false);
    }
  }, [
    defaultQuickBio,
    quickBio,
    defaultBio,
    bio,
    defaultHomeAirportId,
    homeAirportId,
    isBannerDefault,
    isPfpDefault,
  ]);

  const loadAirportOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    getAirports(inputValue).then((airports: string) => {
      const airlinesOptions = JSON.parse(airports).map(
        (airport: { id: string; ident: string; name: string }) => ({
          value: airport.id,
          label: `${airport.ident} - ${airport.name}`,
        }),
      );
      callback(airlinesOptions);
    });
  };

  return (
    <form
      onSubmit={(e) => {
        handleSubmit(e, formAction);
      }}
    >
      <BannerPart
        user={JSON.stringify(userObject)}
        sendBannerState={sendBannerState}
        ref={bannerPartRef}
        state={state}
      />
      <PfpPart
        user={JSON.stringify(userObject)}
        sendPfpState={(pfpState: boolean) => {
          setIsPfpDefault(pfpState);
        }}
        ref={pfpPartRef}
        state={state}
      />
      <StyledInput
        label="Quick bio"
        message={state.quickBio}
        icon={faQuoteLeft}
        className=""
        type="text"
        placeholder="Quick bio"
        id="quickBio"
        name="quickBio"
        maxLength={50}
        defaultValue={defaultQuickBio}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setQuickBio(e.target.value)
        }
        autoComplete="off"
        withCount
      />
      <StyledTextarea
        message={state.bio}
        label="Bio"
        icon={faFont}
        className=""
        rows={8}
        placeholder="Full bio"
        id="bio"
        name="bio"
        maxLength={500}
        defaultValue={defaultBio}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
          setBio(e.target.value)
        }
        autoComplete="off"
        withCount
      />
      <StyledReactAsyncSelect
        label="Home airport"
        id="homeAirport"
        cacheOptions
        loadOptions={loadAirportOptions}
        defaultOptions
        icon={faLocationDot}
        name="homeAirport"
        onChange={(e: { value: string; label: string }) => {
          setHomeAirportId(e ? Number(e.value) : null);
          const fetch = async () => {
            const res = e
              ? JSON.parse(await getAirportById(Number(e.value)))
              : null;
            setHomeAirportInputValue(res ? `${res.ident} - ${res.name}` : "");
          };
          fetch();
        }}
        value={
          homeAirportId
            ? {
                value: homeAirportId.toString(),
                label: `${homeAirportInputValue}`,
              }
            : null
        }
        placeholder="EFHK - Helsinki Vantaa Airport"
        message={state.homeAirport}
      />
      <p aria-live="polite" className="text-red">
        {state.result !== "success" ? state.result : ""}
      </p>
      <SubmitButton showSubmitButton={showSubmitButton} />
    </form>
  );
}
