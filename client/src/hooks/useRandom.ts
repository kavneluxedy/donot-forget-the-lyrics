const useRandom = (max: number) => {
    return console.log(Math.trunc(Math.round((Math.random() * max))));
}

export default useRandom