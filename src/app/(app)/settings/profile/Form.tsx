"use client";

import {
  useState,
  useEffect,
  useRef,
  useActionState,
  ChangeEvent,
  useCallback,
} from "react";
import { updateProfile } from "@/app/actions/user/settings/updateProfile";
import BannerPart from "./Banner";
import PfpPart from "./Pfp";
import {
  faQuoteLeft,
  faFont,
  faLocationDot,
  faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";
import Textarea from "@/app/components/Textarea";
import Input from "@/app/components/Input";
import ThemedReactAsyncSelect from "@/app/components/ThemedReactAsyncSelect";
import { Button } from "@/app/components/Button";
import { requestPresignedUrl } from "@/app/actions/user/requestPresignedUrl";
import resetFields from "@/lib/resetFields";
import handleSubmit from "@/lib/submitWrapper";
import { pgUser } from "@/app/types/data/pgUser";
import axios from "axios";
import FormMessage from "@/app/components/FormMessage";
import { getBannerUrlByUuid, isBannerColor } from "@/lib/profileImages";

export type ProfileFormFields = {
  pfp: string;
  banner: {
    image: string | false;
    color: string | false;
  };
  bio: string;
  quickBio: string;
  homeAirportId: number | null;
};

export type ProfileFormState = {
  banner: string;
  pfp: string;
  quickBio: string;
  bio: string;
  homeAirport: string;
  message: string;
  error: string;
};

const initialState: ProfileFormState = {
  banner: "",
  pfp: "",
  quickBio: "",
  bio: "",
  homeAirport: "",
  message: "",
  error: "",
};

export default function GeneralForm({ userObject }: { userObject: pgUser }) {
  const updateProfileHandler = async (
    prevState: ProfileFormState,
    formData: FormData,
  ) => {
    const newState = resetFields(prevState);

    const bannerMode = formData.get("bannerMode");
    const bannerImage = formData.get("bannerImage");
    let bannerUuid: string | null = null;

    // if image is uploaded and banner mode is image
    if (
      bannerImage &&
      bannerImage instanceof File &&
      bannerImage.size > 0 &&
      bannerMode === "image"
    ) {
      const bannerMimeType = bannerImage.type; // change this
      const bannerPresignedUrl = await requestPresignedUrl("banner", bannerMimeType);
      // if there is no presigned url generated
      if (
        !bannerPresignedUrl.uuid ||
        !bannerPresignedUrl.presignedUrl ||
        !bannerPresignedUrl.fields
      ) {
        newState.banner = "Error initializing picture upload.";
        return { ...newState };
      }

      const fields = bannerPresignedUrl.fields;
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
      const pfpPresignedUrl = await requestPresignedUrl("pfp", pfpMimeType);

      if (
        !pfpPresignedUrl.uuid ||
        !pfpPresignedUrl.presignedUrl ||
        !pfpPresignedUrl.fields
      ) {
        newState.pfp = "Error initializing picture upload.";
        return { ...newState };
      }

      const fields = pfpPresignedUrl.fields;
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

  const [state, formAction, isPending] = useActionState(
    updateProfileHandler,
    initialState,
  );

  const [bannerResetTrigger, setBannerResetTrigger] = useState(0);
  const [pfpResetTrigger, setPfpResetTrigger] = useState(0);
  
  const initial = useRef(true);

  const [bannerChanged, setBannerChanged] = useState(false);
  const [pfpChanged, setPfpChanged] = useState(false);
  const [quickBio, setQuickBio] = useState(userObject.quick_bio);
  const [bio, setBio] = useState(userObject.bio);
  const [homeAirportId, setHomeAirportId] = useState(
    userObject.home_airport_id,
  );

  const [defaults, setDefaults] = useState<ProfileFormFields>({
    pfp: userObject.pfp,
    banner: {
      image: !isBannerColor(userObject.banner) && getBannerUrlByUuid(userObject.banner),
      color: isBannerColor(userObject.banner) && userObject.banner,
    },
    bio: userObject.bio,
    quickBio: userObject.quick_bio,
    homeAirportId: userObject.home_airport_id,
  });

  const [homeAirportInputValue, setHomeAirportInputValue] = useState(""); // needed for the input thing to display the full name of the airport

  useEffect(() => {
    const fetch = async () => {
      if (!homeAirportId) return setHomeAirportInputValue("");
      axios.get(`/api/v1/data/airport/${homeAirportId}`).then((response) => {
        const airport = response.data;
        setHomeAirportInputValue(`${airport.gps_code} - ${airport.name}`);
      });
    };
    fetch();
  }, [homeAirportId]);

  const setDefaultFields = useCallback(async () => {
    const newUserInfo: pgUser = (await axios.get("/api/v1/member")).data;
    setDefaults({
      pfp: newUserInfo.pfp,
      banner: {
        image: !isBannerColor(newUserInfo.banner) && getBannerUrlByUuid(newUserInfo.banner),
        color: isBannerColor(newUserInfo.banner) && newUserInfo.banner,
      },
      bio,
      quickBio,
      homeAirportId,
    });
    setBannerResetTrigger(t => t + 1);
    setPfpResetTrigger(t => t + 1);
    setBannerChanged(false);
    setPfpChanged(false);
  }, [bio, quickBio, homeAirportId]);

  useEffect(() => {
    if(initial.current) {
      initial.current = false;
      return;
    }
    if (!state.error) {
      setDefaultFields();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.error, state.message]);

  function normalize(str: string) {
    return (str || "")
      .replace(/\r\n/g, "\n") // Normalize line endings
      .replace(/[\u200B-\u200D\uFEFF]/g, "") // Remove zero-width chars
      .trim();
  }

  const isUnchanged =
    !bannerChanged &&
    !pfpChanged &&
    defaults.quickBio === quickBio &&
    normalize(defaults.bio) === normalize(bio) &&
    defaults.homeAirportId === homeAirportId;

  const loadAirportOptions = (
    inputValue: string,
    callback: (options: { value: string; label: string }) => void,
  ) => {
    axios
      .get("/api/v1/data/airports", {
        params: {
          q: inputValue,
        },
      })
      .then((response) => {
        const airportOptions = response.data.map(
          (airport: { id: string; gps_code: string; name: string }) => ({
            value: airport.id,
            label: `${airport.gps_code} - ${airport.name}`,
          }),
        );
        callback(airportOptions);
      });
  };

  return (
    <form
      onSubmit={(e) => {
        handleSubmit(e, formAction);
      }}
    >
      <BannerPart
        state={state}
        defaults={defaults}
        resetTrigger={bannerResetTrigger}
        onChange={(changed: boolean) => {
          setBannerChanged(changed);
        }}
      />
      <PfpPart
        state={state}
        defaults={defaults}
        resetTrigger={pfpResetTrigger}
        onChange={(changed: boolean) => {
          setPfpChanged(changed);
        }}
      />
      <Input
        label="Quick bio"
        message={state.quickBio}
        icon={faQuoteLeft}
        className=""
        type="text"
        placeholder="Quick bio"
        id="quickBio"
        name="quickBio"
        maxLength={50}
        defaultValue={defaults.quickBio}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setQuickBio(e.target.value)
        }
        autoComplete="off"
        withCount
      />
      <Textarea
        message={state.bio}
        label="Bio"
        icon={faFont}
        className=""
        rows={8}
        placeholder="Full bio"
        id="bio"
        name="bio"
        maxLength={500}
        defaultValue={defaults.bio}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
          setBio(e.target.value)
        }
        autoComplete="off"
        withCount
      />
      <ThemedReactAsyncSelect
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
            if (!homeAirportId) return setHomeAirportInputValue("");
            axios
              .get(`/api/v1/data/airport/${homeAirportId}`)
              .then((response) => {
                const airport = response.data;
                setHomeAirportInputValue(
                  `${airport.gps_code} - ${airport.name}`,
                );
              });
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
      <Button
        submit
        icon={faFloppyDisk}
        text={isPending ? "Saving changes..." : "Save changes"}
        variant="blue"
        disabled={isPending || isUnchanged}
      />
      { state.message && <FormMessage type="success" className="mt-2">{state.message}</FormMessage> }
      { state.error && <FormMessage type="error" className="mt-2">{state.error}</FormMessage> }
    </form>
  );
}
