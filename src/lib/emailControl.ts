/**
 * * Can't disabled this notification in settings
 * Required e-mail notifications:
 * - E-mail confirm*
 * - E-mail has been confirmed*
 * - Password change link*
 * - Password has been reset*
 * - Picture accepted
 * - Picture rejected
 * 
 * Future e-mails:
 * - Account login
 * - Picture got 10, 100, 500, 1000 likes
 * - 
 */





export async function sendPictureRejectionEmail(email: string, imageUrl: string, username: string, reason: string){
  try{
    const emailData = {
      sender: { email: 'no-reply@simpictures.com', name: 'SimPictures' },
      subject: 'Your picture got rejected',
      templateId: 5,
      params: {
        imageUrl: imageUrl,
        username: username,
        reason: reason
      },
      to: [
        { email: email, name: username }
      ]
    };

    const brevoKey: string = process.env.BREVO as string;

    if (!brevoKey) {
      throw new Error('Brevo key string is not defined');
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': brevoKey,  // Replace with your actual API key
        'content-type': 'application/json',
      },
      body: JSON.stringify(emailData),
    });
  }catch(e) {console.log(e)}
}

export async function sendPictureAcceptanceEmail(email: string, imageUrl: string, username: string, pictureId: string){
  console.log(email, imageUrl, username, pictureId)
  try{
    const emailData = {
      sender: { email: 'no-reply@simpictures.com', name: 'SimPictures' },
      subject: 'Congrats! Your picture got accepted',
      templateId: 4,
      params: {
        imageUrl: imageUrl,
        username: username,
        pictureId: pictureId
      },
      to: [
        { email: email, name: username }
      ]
    };

    const brevoKey: string = process.env.BREVO as string;

    if (!brevoKey) {
      throw new Error('Brevo key string is not defined');
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': brevoKey,  // Replace with your actual API key
        'content-type': 'application/json',
      },
      body: JSON.stringify(emailData),
    });
  }catch(e) {console.log(e)}
}

export async function sendConfirmEmailLink(email: string, username: string, emailKey: string){
  const emailData = {
    sender: { email: 'no-reply@simpictures.com', name: 'SimPictures' },
    subject: 'Confirm your email on SimPictures',
    templateId: 1,
    params: {
      username: username,
      emailKey: emailKey,
      emailReg: email
    },
    to: [
      { email: email, name: username }
    ]
  };


  try{
    const brevoKey: string = process.env.BREVO as string;

    if (!brevoKey) {
      throw new Error('Brevo key string is not defined');
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': brevoKey,  // Replace with your actual API key
        'content-type': 'application/json',
      },
      body: JSON.stringify(emailData),
    });
  }catch(e) {console.log(e)}
}

export async function sendResetLinkEmail(email: string, username: string, resetKey: string){
  const emailData = {
    sender: { email: 'no-reply@simpictures.com', name: 'SimPictures' },
    subject: 'Reset your password on SimPictures',
    templateId: 3,
    params: {
      username: username,
      resetKey: resetKey,
      emailReg: email
    },
    to: [
      { email: email, name: username }
    ]
  };

  try{
    const brevoKey: string = process.env.BREVO as string;

    if (!brevoKey) {
      throw new Error('Brevo key string is not defined');
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': brevoKey,  // Replace with your actual API key
        'content-type': 'application/json',
      },
      body: JSON.stringify(emailData),
    });
  }catch(e) {console.log(e)}
}