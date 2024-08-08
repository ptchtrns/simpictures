"use client"

import { useState, useEffect, useRef } from "react";
import { updateProfile } from '@/app/actions/user/settings/updateProfile'
import { useFormState, useFormStatus } from "react-dom";
import BannerPart from "./banner";
import PfpPart from "./pfp";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faQuoteLeft,
  faFont,
  faLocationDot,
  faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";
import StyledTextarea from "@/app/components/styledComponents/StyledTextarea";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import StyledReactAsyncSelect from "@/app/components/styledComponents/StyledReactAsyncSelect";
import { getAirportByICAO, getAirportById, getAirports } from "@/app/actions/picture/getMetadata";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { pgUser } from "@/app/types/data/pgUser";

const initialState = {
  banner: "",
  pfp: "",
  quickBio: "",
  bio: "",
  homeAirport: "",
  result: ""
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
      const bottomSpace = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      setIsFixed(bottomSpace >= 55);
    };

    checkSpaceFromBottom();
    window.addEventListener('scroll', checkSpaceFromBottom);
    window.addEventListener('resize', checkSpaceFromBottom);

    return () => {
      window.removeEventListener('scroll', checkSpaceFromBottom);
      window.removeEventListener('resize', checkSpaceFromBottom);
    };
  }, []);

  return (
    <>
    <div className={visible && isFixed ? 'mt-16' : ''}></div>
      <div
        className={`${
          isFixed ? 'fixed' : 'block'
        } bottom-6 left-[calc((80+30+6)px*4)] right-[calc((30)px*4)] z-30 transition-transform duration-500 ${
          visible ? 'translate-y-0' : 'translate-y-[400%] fixed'
        }`}
      >
        <StyledButton submit icon={faFloppyDisk} text={pending ? "Saving changes..." : "Save changes" } buttonClassName="btn-blue" className="inline-block text-white" disabled={pending}/>
      </div>
    </>
  );
}

export default function GeneralForm({user}: {user: string}){
  const userObject: pgUser = JSON.parse(user)

  const [state, formAction] = useFormState<any, FormData>(updateProfile, initialState);

  useEffect(() => {
    const fetch = async () => {
      const res = homeAirportId ? JSON.parse(await getAirportById(homeAirportId)) : null
      setHomeAirportInputValue(res ? `${res.ident} - ${res.name}` : "")
    }
    fetch()
  }, [])

  // ref thingies for updating the actual state of banner and pfp

  const bannerPartRef = useRef<{ setActual: () => void } | null>();
  const pfpPartRef = useRef<{ setActual: () => void } | null>();

  const [isBannerDefault, setIsBannerDefault] = useState(true)

  const sendBannerState = (bannerState: boolean) => {
    setIsBannerDefault(bannerState)
  }

  const [isPfpDefault, setIsPfpDefault] = useState(true)

  const sendPfpState = (pfpState: boolean) => {
    setIsPfpDefault(pfpState)
  }
  
  const [defaultQuickBio, setDefaultQuickBio] = useState(userObject.quick_bio)
  const [quickBio, setQuickBio] = useState(userObject.quick_bio)

  const [quickBioCount, setQuickBioCount] = useState(userObject.quick_bio.length)

  const quickBioChange = (value: string) => {
    setQuickBio(value)
    setQuickBioCount(value.length)
  }

  const [defaultBio, setDefaultBio] = useState(userObject.bio)
  const [bio, setBio] = useState(userObject.bio)

  const [bioCount, setBioCount] = useState(userObject.bio.length)

  const bioChange = (value: string) => {
    setBio(value)
    setBioCount(value.length)
  }

  const [defaultHomeAirportId, setDefaultHomeAirportId] = useState(userObject.home_airport_id)
  const [homeAirportId, setHomeAirportId] = useState(userObject.home_airport_id)

  const [homeAirportInputValue, setHomeAirportInputValue] = useState("") // needed for the input thing to display the full name of the airport

  const [showSubmitButton, setShowSubmitButton] = useState(false)

  useEffect(() => { // when form state changes
    if(state.result === "success"){ // and the value of the state.result is success
      bannerPartRef?.current?.setActual()
      pfpPartRef?.current?.setActual()
      setDefaultQuickBio(quickBio)
      setDefaultBio(bio)
      setDefaultHomeAirportId(homeAirportId)
      state.result = ""
    }
  }, [state, state.result, bio, homeAirportId, quickBio]) // both state and state.result are required
  
  useEffect(() => {
    console.log(defaultHomeAirportId, homeAirportId)
    if(
      defaultQuickBio !== quickBio ||
      defaultBio !== bio ||
      defaultHomeAirportId !== homeAirportId ||
      !isBannerDefault ||
      !isPfpDefault
      ){
      setShowSubmitButton(true)
    }else{
      setShowSubmitButton(false)
    }
  }, [defaultQuickBio, quickBio, defaultBio, bio, defaultHomeAirportId, homeAirportId, isBannerDefault, isPfpDefault])

  const loadAirportOptions = (inputValue: string, callback: any) => {
    getAirports(inputValue).then((airports: any) => {
      const airlinesOptions = JSON.parse(airports).map(
        (airport: any) => ({
          value: airport.id,
          label: `${airport.ident} - ${airport.name}`,
        })
      )
      callback(airlinesOptions)
    })
  }

  return(
    <form action={formAction}>
      <BannerPart user={JSON.stringify(userObject)} sendBannerState={sendBannerState} ref={bannerPartRef} state={state} />
      <PfpPart user={JSON.stringify(userObject)} sendPfpState={sendPfpState} ref={pfpPartRef} state={state} />
      <label htmlFor="quickBio">
        Quick bio
      </label>
      <StyledInput icon={faQuoteLeft} className="" type="text" placeholder="Quick bio" id="quickBio" name="quickBio" maxLength={50} defaultValue={defaultQuickBio} onChange={(value: string) => quickBioChange(value)} autoComplete="off" />
      <div className="w-full text-right"><span id="current">{quickBioCount}</span><span id="maximum">/50</span></div>
      <p aria-live="polite" className="text-red">{state.quickBio}</p>
      <label htmlFor="bio">
        Bio
      </label>
      <StyledTextarea icon={faFont} className="" rows={8} placeholder="Full bio" id="bio" name="bio" maxLength={500} defaultValue={defaultBio} onChange={(value: string) => bioChange(value)} autoComplete="off" />
      <div className="w-full text-right"><span id="current">{bioCount}</span><span id="maximum">/500</span></div>
      <p aria-live="polite" className="text-red">{state.bio}</p>
      <label htmlFor="homeAirport">
        Home airport
      </label>
      <StyledReactAsyncSelect
        id="homeAirport"
        cacheOptions
        loadOptions={loadAirportOptions}
        defaultOptions
        icon={faLocationDot}
        name="homeAirport"
        onChange={(e: { value: string; label: string }) => {
          setHomeAirportId(e ? Number(e.value) : null)
          const fetch = async () => {
            const res = e ? JSON.parse(await getAirportById(Number(e.value))) : null
            setHomeAirportInputValue(res ? `${res.ident} - ${res.name}` : "")
          }
          fetch()
        }
        }
        value={homeAirportId ? {value: homeAirportId, label: `${homeAirportInputValue}`} : null}
        placeholder="EFHK - Helsinki Vantaa Airport"
        message={state.homeAirport}
      />
      <p aria-live="polite" className="text-red">{state.result !== "success" ? state.result : ''}</p>
      <SubmitButton showSubmitButton={showSubmitButton} />
    </form>
  )
}