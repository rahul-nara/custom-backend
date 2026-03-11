import Image from "next/image";

export default function Loading() {
    return (
        <div className="flex flex-col items-center justify-center h-screen">
            <div className="w-[150px] h-[150px]">
                <Image src="/images/loading.gif" alt="loading" width={100} height={100} />
            </div>
        </div>
    )
}