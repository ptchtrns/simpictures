import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const OPENID_URL = 'https://api.ivao.aero/.well-known/openid-configuration';

export async function GET(req: NextRequest) {
  try {
    const openIdConfig = await axios.get(OPENID_URL).then(res => res.data);
    const token = await axios.post(openIdConfig.token_endpoint, {
        grant_type: 'client_credentials',
        client_id: '1784e281-fe3e-48f3-8062-efa11780c01f',
        client_secret: 'HHOMvLQsaKUU4SSFSHlv8mFpDKbggGIP'
    }).then(res => res.data);
    console.log('Got client token:', token);
    return NextResponse.json({ result: "Success" }, { status: 200 });
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json(
      { error: "Error ivao test" },
      { status: 500 },
    );
  }
}
