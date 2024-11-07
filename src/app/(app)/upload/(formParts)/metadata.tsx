'use client'

import { useEffect, useState, useCallback, useContext } from 'react'

import StyledReactAsyncCreatableSelect from '@/app/components/styledComponents/StyledReactAsyncCreatableSelect'
import StyledReactAsyncSelect from '@/app/components/styledComponents/StyledReactAsyncSelect'
import StyledReactSelect from '@/app/components/styledComponents/StyledReactSelect'
import StyledTextarea from '@/app/components/styledComponents/StyledTextarea'
import StyledInput from '@/app/components/styledComponents/StyledInput'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faDisplay,
  faPlay,
  faPlane,
  faBuilding,
  faPlaneDeparture,
  faPlaneArrival,
  faWalkieTalkie,
  faHashtag,
  faLocationDot,
  faClock,
  faPuzzlePiece,
  faRoute,
  faAlignLeft,
} from '@fortawesome/free-solid-svg-icons'
import {
  getAddons,
  getAirlines,
  getAirports,
  getFlightsims,
  getAircraft,
  getAirportById,
} from '@/app/actions/picture/getMetadata'
import StyledRadio from '@/app/components/styledComponents/StyledRadio'
import { UploadContext } from '../form'
import Image from 'next/image'
import getDistanceBetweenAirports from '@/app/actions/picture/distance'
import Checkbox from '@/app/components/styledComponents/Checkbox'
import locationPrefixOptionsArray from '@/lib/locationPrefixOptionsArray'
import FormMessage from '@/app/components/FormMessage'
import { StyledLink } from '@/app/components/styledComponents/StyledLink'
import StyledSelect from '@/app/components/styledComponents/StyledSelect'
import WarningBlock from '@/app/components/WarningBlock'

export default function MetadataPart() {
  const { step, setStep, previewURL, ratio, croppedAreaPixels, state } =
    useContext(UploadContext)

  const [rerenderKey, setRerenderKey] = useState<number>(0)

  const [croppedImagePreviewURL, setCroppedImagePreviewURL] = useState('')

  const [flightsim, setFlightsim] = useState('')
  const [aircraft, setAircraft] = useState('')
  const [aircraftValue, setAircraftValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null)
  const [airline, setAirline] = useState('')
  const [airlineValue, setAirlineValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null)
  const [departure, setDeparture] = useState('')
  const [departureValue, setDepartureValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null)
  const [arrival, setArrival] = useState('')
  const [arrivalValue, setArrivalValue] = useState<{
    readonly label: string;
    readonly value: string;
  } | null>(null)
  const [distance, setDistance] = useState(0)
  const [registration, setRegistration] = useState<string>('')
  const [isAirline, setIsAirline] = useState<boolean>(true)
  const [locationType, setLocationType] = useState<string>('')
  const [locationAirport, setLocationAirport] = useState<string>('')
  const [locationString, setLocationString] = useState<string>('')
  const [flightNumber, setFlightNumber] = useState<string>('')
  const [callsign, setCallsign] = useState<string>('')
  const [flightTime, setFlightTime] = useState<string>('')
  const [agree, setAgree] = useState<boolean>(false)
  const [addonsValue, setAddonsValue] = useState<{
    readonly label: string;
    readonly value: string;
  }[]>([])
  const [license, setLicense] = useState<string>("")

  useEffect(() => {
    async function fetchDistance() {
      setDistance(await getDistanceBetweenAirports(Number(departureValue?.value), Number(arrivalValue?.value)))
    }

    if (departure && arrival) fetchDistance()
  }, [departure, arrival])

  useEffect(() => { // reset custom location and icao location values on location prefix change
    setLocationString("")
    setLocationAirport("")
  }, [locationType])

  useEffect(() => {
    window.scrollTo(0, 0)
    if(state.message === "OK") setStep(5)
  }, [state, setStep])

  useEffect(() => {
    // this useEffect is used to update step from 3 to 4, which means that the form is filled in and the information can be submitted
    if (step !== 3 && step !== 4) return
    if (!flightsim) return setStep(3)
    if (!aircraft) return setStep(3)
    if (isAirline && !airline) return setStep(3)
    if (!locationType) return setStep(3)
    if (locationType === 'cruise' && !locationString) return setStep(3)
    if (locationType !== 'cruise' && !locationAirport) return setStep(3)
    if (!agree) return setStep(3)
    if (!license) return setStep(3)
    return setStep(4)
  }, [
    flightsim,
    aircraft,
    airline,
    registration,
    isAirline,
    locationType,
    locationString,
    locationAirport,
    flightNumber,
    callsign,
    flightTime,
    license,
    agree,
    step,
    setStep,
  ])

  useEffect(() => {
    const image = new window.Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')!

      // Set canvas dimensions to the cropped area
      canvas.width = croppedAreaPixels.width
      canvas.height = croppedAreaPixels.height

      // Draw the cropped portion of the image onto the canvas
      context.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        canvas.width,
        canvas.height
      )

      // Convert the cropped canvas to a Data URL
      const croppedDataURL = canvas.toDataURL('image/jpeg') // You can change 'image/jpeg' to 'image/png' if needed

      // Set the cropped image as the source for the <img> tag
      setCroppedImagePreviewURL(croppedDataURL)
      canvas.parentNode?.removeChild(canvas)
    }
    image.src = previewURL
  }, [croppedAreaPixels, previewURL])

  const loadFlightsimOptions = (inputValue: string, callback: any) => {
    getFlightsims(inputValue).then((flightsims: any) => {
      const flightsimOptions = JSON.parse(flightsims).map(
        ({ id: value, name: label }: any) => ({ value, label })
      )
      callback(flightsimOptions)
    })
  }

  const loadAircraftOptions = (inputValue: string, callback: any) => {
    getAircraft(inputValue, flightsim).then((planes: any) => {
      const planesOptions = JSON.parse(planes).map(
        ({ id: value, name: label }: any) => ({ value, label })
      )
      callback(planesOptions)
    })
  }

  const loadAirlineOptions = (inputValue: string, callback: any) => {
    getAirlines(inputValue).then((airlines: any) => {
      const airlinesOptions = JSON.parse(airlines).map(
        ({ id: value, name: label }: any) => ({ value, label })
      )
      callback(airlinesOptions)
    })
  }

  const loadDepartureOptions = (inputValue: string, callback: any) => {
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

  const loadArrivalOptions = (inputValue: string, callback: any) => {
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

  const loadLocationAirportOptions = (inputValue: string, callback: any) => {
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

  const loadAddonsOptions = (inputValue: string, callback: any) => {
    getAddons(inputValue, flightsim).then((addons: any) => {
      const addonsOptions = JSON.parse(addons).map(
        ({ id: value, name: label }: any) => ({ value, label })
      )
      callback(addonsOptions)
    })
  }

  return (
    <div className="px-6 sm:px-12 py-8 !overflow-visible">
      <div className={`w-full relative mb-4`} style={{ aspectRatio: ratio }}>
        <Image
          src={croppedImagePreviewURL}
          alt="Image preview"
          fill={true}
          className="object-contain rounded-lg"
        />
      </div>
      <FormMessage>{state.picture}</FormMessage>
      <div>
        <StyledReactAsyncSelect
          label="Flight simulator"
          required
          id="flightsimSelect"
          cacheOptions
          loadOptions={loadFlightsimOptions}
          defaultOptions
          icon={faPlay}
          name="flightsim"
          onChange={(selected: any) => {
            setFlightsim('')
            setTimeout(() => {
              // timeout here is because the flightsim change to "" is not being registered without it
              setFlightsim(selected ? selected.value : '')
            }, 1)
          }}
          placeholder="X-Plane 12"
          message={state.flightsim}
        />
      </div>
      {flightsim && (
        <div key={rerenderKey}>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledReactAsyncCreatableSelect
                label="Aircraft"
                required
                id="aircraftSelect"
                cacheOptions
                loadOptions={loadAircraftOptions}
                defaultOptions
                icon={faPlane}
                name="aircraft"
                onChange={(selected: { value: string; label: string } | null) => {
                  setAircraftValue(selected)
                  setAircraft(selected ? selected.value : '')
                }}
                onCreateOption={(e: any) => {
                  setAircraftValue({label: e, value: `Custom: ${e}`})
                  setAircraft(`Custom: ${e}`)
                }}
                placeholder="Default C172"
                message={state.aircraft}
                value={aircraftValue}
              />
            </div>
            <div className="flex-1">
              <StyledInput
                label="Aircraft registration"
                icon={faPlane}
                type="text"
                placeholder="OY-GKN"
                id="aircraftReg"
                name="aircraftReg"
                maxLength={8}
                value={registration}
                onChange={(value: string) =>
                  setRegistration(
                    value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase()
                  )
                }
                message={state.aircraftReg}
              />
            </div>
          </div>
          <div>
            <label className="mb-2 block">Airline type<span className="text-color-warning">*</span></label>
            <div className="mb-4 flex flex-row space-x-4">
              <div>
                <StyledRadio
                  name="airlineType"
                  value="withAirline"
                  text="Choose airline"
                  checked={isAirline === true}
                  onChange={() => setIsAirline(true)}
                />
              </div>
              <div>
                <StyledRadio
                  name="airlineType"
                  value="withoutAirline"
                  text="Private/No airline"
                  checked={isAirline === false}
                  onChange={() => setIsAirline(false)}
                />
              </div>
            </div>
          </div>
          {isAirline && (
            <div>
              <StyledReactAsyncCreatableSelect
                label="Airline"
                required
                id="airlineSelect"
                cacheOptions
                loadOptions={loadAirlineOptions}
                defaultOptions
                icon={faBuilding}
                name="airline"
                onChange={(selected: { value: string; label: string } | null) => {
                  setAirlineValue(selected)
                  setAirline(selected ? selected.value : '')
                }
                }
                onCreateOption={(e: any) => {
                  setAirlineValue({label: e, value: `Custom: ${e}`})
                  setAirline(`Custom: ${e}`)
                }}
                placeholder="Lufthansa"
                message={state.airline}
                value={airlineValue}
              />
            </div>
          )}
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledReactAsyncSelect
                label="Departure"
                id="departureSelect"
                cacheOptions
                loadOptions={loadDepartureOptions}
                defaultOptions
                icon={faPlaneDeparture}
                name="departure"
                onChange={(selected: { value: string; label: string } | null) => {
                  async function fetch(){
                    const res = selected ? JSON.parse(await getAirportById(Number(selected.value))) : null
                    setDeparture(res ? `${res.ident} - ${res.name}` : '')
                    setDepartureValue(selected)
                  }
                  fetch()
                }}
                placeholder="EFHK - Helsinki Vantaa Airport"
                message={state.departure}
              />
            </div>
            <div className="flex-1">
              <StyledReactAsyncSelect
                label="Arrival"
                id="arrivalSelect"
                cacheOptions
                loadOptions={loadArrivalOptions}
                defaultOptions
                icon={faPlaneArrival}
                name="arrival"
                onChange={(selected: { value: string; label: string } | null) => {
                  async function fetch(){
                    const res = selected ? JSON.parse(await getAirportById(Number(selected.value))) : null
                    setArrival(res ? `${res.ident} - ${res.name}` : '')
                    setArrivalValue(selected)
                  }
                  fetch()
                }}
                placeholder="EFRO - Rovaniemi Airport"
                message={state.arrival}
              />
            </div>
          </div>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledInput
                label="Flight number"
                icon={faHashtag}
                type="text"
                placeholder="BAW996"
                id="flightNumber"
                name="flightNumber"
                maxLength={8}
                value={flightNumber}
                onChange={(value: string) =>
                  setFlightNumber(
                    value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
                  )
                }
                message={state.flightNumber}
              />
            </div>
            <div className="flex-1">
              <StyledInput
                label="Callsign"
                icon={faWalkieTalkie}
                type="text"
                placeholder="BAW96E"
                id="callsign"
                name="callsign"
                maxLength={8}
                value={callsign}
                onChange={(value: string) =>
                  setCallsign(value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())
                }
                message={state.callsign}
              />
            </div>
          </div>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledInput
                label="Flight time in zulu"
                icon={faClock}
                type="text"
                placeholder="0000"
                id="flightTime"
                name="flightTime"
                maxLength={4}
                value={flightTime}
                onChange={(value: string) =>
                  setFlightTime(value.replace(/[^0-9]/g, ''))
                }
                message={state.flightTime}
                onFocus={(e: any) => e.target.select()}
                onBlur={() => {
                  setFlightTime(flightTime => flightTime.replace(/[^0-9]/g, '').padStart(4, '0') !== "0000" ? flightTime.replace(/[^0-9]/g, '').padStart(4, '0') : "");
                }}
              />
            </div>
            <div className="flex-1">
              <StyledInput
                label="Flight distance"
                icon={faRoute}
                type="text"
                placeholder="0nm"
                id="flightDistance"
                name="flightDistance"
                maxLength={4}
                value={distance !== 0 ? distance + 'nm' : ''}
                disabled={true}
              />
            </div>
          </div>
          <div className="flex flex-col lg:flex-row">
            <div className="flex-1 lg:pr-4">
              <StyledReactSelect
                label="Location prefix"
                required
                id="locationPrefix"
                options={locationPrefixOptionsArray}
                icon={faLocationDot}
                name="locationPrefix"
                onChange={(selected: any) => setLocationType(selected ? selected.value : '')}
                placeholder="Cruising above"
                message={state.locationPrefix}
              />
            </div>
            {locationType !== 'cruise' && locationType && (
              <div className="flex-1">
                <StyledReactAsyncSelect
                  label="Location ICAO"
                  required
                  id="locationAirportselect"
                  cacheOptions
                  loadOptions={loadLocationAirportOptions}
                  defaultOptions
                  icon={faLocationDot}
                  name="locationAirport"
                  placeholder="EFHK - Helsinki Vantaa Airport"
                  onChange={(selected: { value: string; label: string }) => {
                    async function fetch(){
                      const res = selected ? JSON.parse(await getAirportById(Number(selected.value))) : null
                      setLocationAirport(res ? `${res.ident} - ${res.name}` : '')
                    }
                    fetch()
                  }}
                  message={state.locationAirport}
                />
              </div>
            )}
            {locationType === 'cruise' && (
              <div className="flex-1">
                <StyledInput
                  label="Custom location"
                  required
                  icon={faLocationDot}
                  type="text"
                  placeholder="The Pacific Ocean"
                  id="CustomLocation"
                  name="locationString"
                  maxLength={100}
                  onChange={(value: string) => setLocationString(value)}
                  message={state.locationString}
                />
              </div>
            )}
            {!locationType && <div className="flex-1"></div>}
          </div>
          <div>
            <StyledReactAsyncCreatableSelect
              label="Addons"
              id="addonsSelect"
              cacheOptions
              loadOptions={loadAddonsOptions}
              defaultOptions
              icon={faPuzzlePiece}
              name="addons"
              isMulti={true}
              placeholder="Addons"
              message={state.addons}
              onChange={(selected: {
                readonly label: string;
                readonly value: string;
              }[]) => {
                setAddonsValue(selected)
              }}
              onCreateOption={(selected: string) => {
                setAddonsValue(prev => [...prev, {label: selected, value: `Custom: ${selected}`}])
              }}
              value={addonsValue}
            />
          </div>
          <div>
            <StyledTextarea
              label="Description"
              icon={faAlignLeft}
              placeholder="Write a description"
              id="description"
              name="description"
              rows={8}
              maxLength={1000}
              message={state.description}
            />
          </div>
          <div className="mb-4">
            <StyledSelect name="license" value={license} onChange={(val: string) => setLicense(val)} label="License" id="licenseChoose" required>
              <option disabled selected value="">Select a license</option>
              <option>All Rights Reserved</option>
              <option>Creative Commons BY-ND 4.0</option>
            </StyledSelect>
            {license === "All Rights Reserved" && (
              <WarningBlock>
                <h3 className="font-bold">All Rights Reserved</h3>
                <p>The image cannot be copied or redistributed without the author&apos;s explicit permission. Sharing the URL to the image on the website is allowed.</p>
              </WarningBlock>
            )}
            {license === "Creative Commons BY-ND 4.0" && (
              <WarningBlock>
                <h3 className="font-bold">Creative Commons BY-ND 4.0</h3>
                <p>The image may be copied and distributed for any purpose, including commercial use, provided attribution is given. Learn more about this license here: <StyledLink withIcon href="https://creativecommons.org/licenses/by-nd/4.0/" isExternal>Creative Commons BY-ND 4.0</StyledLink>.</p>
              </WarningBlock>
            )}
          </div>
          <div>
            <div><Checkbox checked={false} id="agree" name="agree" onChange={(val) => setAgree(val)} message={state.agree} required>This content complies with <StyledLink href="https://simpictures.com/docs/guidelines" withIcon isExternal>Guidelines</StyledLink> </Checkbox></div>
          </div>
          <div>
            <FormMessage>{state.message}</FormMessage>
          </div>
        </div>
      )}
    </div>
  )
}
