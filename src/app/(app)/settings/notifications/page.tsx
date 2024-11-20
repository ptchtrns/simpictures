import StyledSelect from "@/app/components/styledComponents/StyledSelect";

const page = () => {
  return (
    <>
      <h2 className="text-xl font-bold mb-2">Notifications</h2>
      <div className="flex flex-col">
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Submission accepted</span>
            <StyledSelect
              name="a"
              value=""
              id="a"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>E-mail</option>
            </StyledSelect>
          </label>
        </div>
      </div>
    </>
  );
};

export default page;
