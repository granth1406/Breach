import bcrypt from "bcrypt";

const Salt_Rounds = 12;

export const hashPassword = async (password) => {
    return bcrypt.hash(password, Salt_Rounds);
}

export const comparePassword = async (password, hash) => {
    if (!password || !hash) {
        return false;
    }

    return bcrypt.compare(password, hash);
}