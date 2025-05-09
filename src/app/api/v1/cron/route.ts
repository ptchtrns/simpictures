import { revalidatePath } from 'next/cache';
import type { NextRequest } from 'next/server';
 
export function GET(request: NextRequest) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return new Response('Unauthorized', {
            status: 401,
        });
    }
    
    revalidatePath('/api/v1/pintegrations/vatsim');
    revalidatePath('/api/v1/pintegrations/ivao');
    revalidatePath('/api/v1/pintegrations/where2fly');

    return Response.json({ success: true });
}