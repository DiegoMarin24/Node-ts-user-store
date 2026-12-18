import { bcryptAdapter, JwtAdapter } from "../../config";
import { UserModel } from "../../data";
import { CustomError, LoginUserDto, RegisterUserDto, UserEntity } from "../../domain";

export class AuthService {
    // DI
    constructor() {}

    public async registerUser( registerUserDto: RegisterUserDto ) {

        const existUser = await UserModel.findOne({email: registerUserDto.email});
        if ( existUser ) throw CustomError.badRequest('Email already exists');

        try {
            const user = new UserModel(registerUserDto);
            

            // encriptar la contraseña
            user.password = bcryptAdapter.hash( registerUserDto.password );

            await user.save();
            // JWT <-- para mantener la autenticación del usuario
           

            // Email de confirmación
            const { password, ...rest } = UserEntity.fromObject(user);

            const token = await JwtAdapter.generateToken({ id: user.id, email: user.email });
            if ( !token ) throw CustomError.internalServerError('Error while creating JWT');

            return {
                user: {...rest},
                token: token
            };
            
        } catch (error) {
            throw CustomError.internalServerError(`${error}`);
        }

    }

    public async loginUser( loginUserDto: LoginUserDto ) {
        // FindOne para verificar si existe

        const user = await UserModel.findOne({email: loginUserDto.email});
        if ( !user ) throw CustomError.badRequest('Email not exist');   


        // isMatch.... bcrypt.....compare( 123456, KSJAKSJKAjaksjkaJ)
        const isMatch = bcryptAdapter.compare( loginUserDto.password, user.password );
        if ( !isMatch ) throw CustomError.badRequest('Password is not valid');

        const {password, ...rest} = UserEntity.fromObject(user);

        const token = await JwtAdapter.generateToken({ id: user.id, email: user.email });
        if ( !token ) throw CustomError.internalServerError('Error while creating JWT');

        return {
            user:{...rest},
            token: token,
        }
    }

}