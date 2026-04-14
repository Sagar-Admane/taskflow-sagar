import jwt from "jsonwebtoken"

const JWT_SECRET = process.env.JWT_SECRET

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required")
}

export const generateToken = (user : {id : string, email : string}) => {

    return jwt.sign({
        user_id : user.id,
        user_email : user.email
    }, JWT_SECRET, {expiresIn: "24h"})
}

export const verifyToken = (token : string) => {
        return jwt.verify(token, JWT_SECRET)
}